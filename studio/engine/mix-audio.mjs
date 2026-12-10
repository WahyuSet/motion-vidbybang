/* =========================================================================
   Multi-Chapter Stitcher & Audio Mixer (mix-audio.mjs)
   - Menyambung 1 atau banyak bab MP4 (exact-frame concat, 0 ms drift)
   - Memasang VO utama + auto-loop BGM (untuk video 5-10 menit)
   - Auto-ducking BGM memakai sidechaincompress saat VO berbicara
   - Memasang SFX di milidetik presisi via adelay + limiter bersih (alimiter)
   - Melewati file BGM/SFX yang belum ada di sound-pack/ dengan peringatan jelas
   Pakai:
     node studio/engine/mix-audio.mjs <audio.json> <out.mp4>
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const [cfgArg, outArg] = process.argv.slice(2);
if (!cfgArg || !outArg) {
  console.error('Pakai: node studio/engine/mix-audio.mjs <audio.json> <out.mp4>');
  process.exit(1);
}

const cfgPath = path.resolve(cfgArg);
const baseDir = path.dirname(cfgPath);
const outMp4 = path.resolve(outArg);
const cfg = JSON.parse(await readFile(cfgPath, 'utf8'));

function resolveRel(p) {
  return path.isAbsolute(p) ? p : path.resolve(baseDir, p);
}

function probeDuration(file) {
  const r = spawnSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file
  ], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe gagal untuk ${file}: ${r.stderr}`);
  return Number(r.stdout.trim());
}

const chapters = (cfg.chapters || []).map(resolveRel);
if (!chapters.length) throw new Error('audio.json harus memiliki minimal 1 item pada "chapters".');
for (const c of chapters) {
  if (!existsSync(c)) throw new Error(`File video bab tidak ditemukan: ${c}`);
}

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'bm-mix-'));
try {
  await mkdir(path.dirname(outMp4), { recursive: true });

  // 1. Siapkan video sumber (concat jika > 1 bab)
  let videoFile = chapters[0];
  if (chapters.length > 1) {
    const listFile = path.join(tmpDir, 'concat.txt');
    const lines = chapters.map(c => `file '${c.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`);
    await writeFile(listFile, lines.join('\n'), 'utf8');
    videoFile = path.join(tmpDir, 'stitched.mp4');
    const rc = spawnSync('ffmpeg', [
      '-y', '-f', 'concat', '-safe', '0', '-i', listFile,
      '-c', 'copy', '-movflags', '+faststart', videoFile
    ], { encoding: 'utf8' });
    if (rc.status !== 0) throw new Error(`Concat gagal:\n${rc.stderr}`);
  }

  const totalDur = probeDuration(videoFile);
  console.log(`Video sumber: ${chapters.length} bab, total durasi ${totalDur.toFixed(3)}s`);

  // 2. Validasi VO, BGM, dan SFX (skip file opsional yang belum ada dengan warning)
  const voFile = cfg.vo ? resolveRel(cfg.vo) : null;
  const hasVO = Boolean(voFile && existsSync(voFile));
  if (voFile && !hasVO) console.warn(`[WARN] File VO tidak ditemukan, dilewati: ${voFile}`);

  const bgmList = [];
  for (const b of (cfg.bgm || [])) {
    const f = resolveRel(b.file);
    if (!existsSync(f)) {
      console.warn(`[WARN] BGM tidak ditemukan (dilewati): ${f}`);
      continue;
    }
    bgmList.push({ ...b, absFile: f });
  }

  const sfxList = [];
  for (const s of (cfg.sfx || [])) {
    const f = resolveRel(s.file);
    if (!existsSync(f)) {
      console.warn(`[WARN] SFX tidak ditemukan (dilewati): ${f}`);
      continue;
    }
    sfxList.push({ ...s, absFile: f });
  }

  if (!hasVO && !bgmList.length && !sfxList.length) {
    const cp = spawnSync('ffmpeg', ['-y', '-i', videoFile, '-c', 'copy', outMp4], { encoding: 'utf8' });
    if (cp.status !== 0) throw new Error(cp.stderr);
    console.log('MIX_OK (video tanpa audio):', outMp4);
    process.exit(0);
  }

  // 3. Susun filter_complex FFmpeg: VO + Auto-Loop BGM (auto-ducking) + SFX (adelay) + alimiter
  const ffArgs = ['-y', '-i', videoFile];
  let idx = 1;
  let voIdx = null;
  if (hasVO) {
    ffArgs.push('-i', voFile);
    voIdx = idx++;
  }
  const bgmInputs = bgmList.map(b => {
    ffArgs.push('-stream_loop', '-1', '-i', b.absFile);
    return { ...b, idx: idx++ };
  });
  const sfxInputs = sfxList.map(s => {
    ffArgs.push('-i', s.absFile);
    return { ...s, idx: idx++ };
  });

  const filters = [];
  const finalTracks = [];

  // Siapkan track VO (auto-normalize ke -16 LUFS agar VO selalu dominan, lalu stereo 48kHz)
  if (hasVO) {
    const voVol = Number(cfg.voVolume ?? 1.0);
    const normVo = cfg.normalizeVo !== false;
    const voChain = normVo
      ? `[${voIdx}:a]loudnorm=I=-16:TP=-1.5:LRA=11,aformat=sample_rates=48000:channel_layouts=stereo,volume=${voVol},apad,atrim=0:${totalDur.toFixed(4)}[vo_raw]`
      : `[${voIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${voVol},apad,atrim=0:${totalDur.toFixed(4)}[vo_raw]`;
    filters.push(voChain);
    if (bgmInputs.length) {
      filters.push(`[vo_raw]asplit=2[vo_main][vo_sc]`);
      finalTracks.push('[vo_main]');
    } else {
      finalTracks.push('[vo_raw]');
    }
  }

  // Siapkan track BGM (default 0.12 + plafon aman 0.18 agar selalu jauh di bawah VO + auto-ducking)
  if (bgmInputs.length) {
    const bgmTags = [];
    const maxBgmVol = cfg.allowLoudBgm ? 1.0 : Number(cfg.maxBgmVolume ?? 0.18);
    bgmInputs.forEach((b, i) => {
      const start = Math.max(0, Number(b.start ?? 0));
      const end = Math.min(totalDur, Number(b.end ?? totalDur));
      const dur = Math.max(0.2, end - start);
      const vol = Math.min(maxBgmVol, Math.max(0, Number(b.volume ?? 0.12)));
      const fi = Math.min(Number(b.fadeIn ?? 0.8), dur / 2);
      const fo = Math.min(Number(b.fadeOut ?? 1.2), dur / 2);
      const delayMs = Math.round(start * 1000);
      const tag = `bgm_${i}`;
      let chain = `[${b.idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${dur.toFixed(4)},asetpts=PTS-STARTPTS,volume=${vol}`;
      if (fi > 0) chain += `,afade=t=in:st=0:d=${fi.toFixed(3)}`;
      if (fo > 0) chain += `,afade=t=out:st=${Math.max(0, dur - fo).toFixed(3)}:d=${fo.toFixed(3)}`;
      if (delayMs > 0) chain += `,adelay=${delayMs}|${delayMs}`;
      chain += `,apad,atrim=0:${totalDur.toFixed(4)}[${tag}]`;
      filters.push(chain);
      bgmTags.push(`[${tag}]`);
    });

    if (bgmTags.length === 1) {
      filters.push(`${bgmTags[0]}anull[bgm_bed]`);
    } else {
      filters.push(`${bgmTags.join('')}amix=inputs=${bgmTags.length}:duration=longest:normalize=0[bgm_bed]`);
    }

    if (hasVO) {
      const dk = cfg.ducking || {};
      const th = Number(dk.threshold ?? 0.025);
      const ratio = Number(dk.ratio ?? 6);
      const att = Number(dk.attack ?? 15);
      const rel = Number(dk.release ?? 420);
      filters.push(`[bgm_bed][vo_sc]sidechaincompress=threshold=${th}:ratio=${ratio}:attack=${att}:release=${rel}:knee=4[bgm_duck]`);
      finalTracks.push('[bgm_duck]');
    } else {
      finalTracks.push('[bgm_bed]');
    }
  }

  // Siapkan SFX per milidetik presisi (default 0.22 + plafon 0.32 + limiter bus 0.45 agar tidak mengagetkan)
  if (sfxInputs.length) {
    const sfxTags = [];
    const maxSfxVol = cfg.allowLoudSfx ? 1.0 : Number(cfg.maxSfxVolume ?? 0.32);
    sfxInputs.forEach((s, i) => {
      const delayMs = Math.max(0, Math.round(Number(s.at || 0) * 1000));
      const vol = Math.min(maxSfxVol, Math.max(0, Number(s.volume ?? 0.22)));
      const tag = `sfx_${i}`;
      filters.push(`[${s.idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${vol},adelay=${delayMs}|${delayMs},apad,atrim=0:${totalDur.toFixed(4)}[${tag}]`);
      sfxTags.push(`[${tag}]`);
    });
    if (sfxTags.length === 1) {
      filters.push(`${sfxTags[0]}highpass=f=45,alimiter=limit=0.45:attack=3:release=40[sfx_bus]`);
    } else {
      filters.push(`${sfxTags.join('')}amix=inputs=${sfxTags.length}:duration=longest:normalize=0,highpass=f=45,alimiter=limit=0.45:attack=3:release=40[sfx_bus]`);
    }
    finalTracks.push('[sfx_bus]');
  }

  // Mix akhir + alimiter bersih (tanpa memompa noise floor di jeda sunyi)
  if (finalTracks.length === 1) {
    filters.push(`${finalTracks[0]}alimiter=limit=0.95:attack=5:release=50[aout]`);
  } else {
    filters.push(`${finalTracks.join('')}amix=inputs=${finalTracks.length}:duration=longest:normalize=0,alimiter=limit=0.95:attack=5:release=50[aout]`);
  }

  ffArgs.push(
    '-filter_complex', filters.join(';'),
    '-map', '0:v:0',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-t', totalDur.toFixed(6),
    '-movflags', '+faststart',
    outMp4
  );

  const res = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`Mix audio gagal:\n${res.stderr.slice(-1200)}`);
  }
  console.log(`MIX_OK (VO:${hasVO ? 'ya' : 'tidak'}, BGM:${bgmInputs.length}, SFX:${sfxInputs.length}) -> ${outMp4}`);
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}

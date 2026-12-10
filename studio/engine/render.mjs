/* =========================================================================
   Frame-Exact Zero-Drop Renderer (render.mjs)
   - Warna TV-range standar broadcast: yuv420p + bt709 (anti yuvj420p pudar)
   - Mendukung 1 file HTML maupun batch multi-bab dari chapters.json (0 ms drift)
   Pakai:
     Single : node studio/engine/render.mjs <file.html> <out.mp4> [--fps 30] [--crf 17] [--vo assets/vo.wav] [--lossless-png] [--frames N] [--gpu]
     Multi  : node studio/engine/render.mjs --chapters <chapters.json> [--only ch02] [--fps 30] [--crf 17] [--jobs 3] [--lossless-png] [--gpu]
   ========================================================================= */
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

function parseArgs(argv) {
  const opts = { pos: [], fps: 30, crf: 17, losslessPng: false, gpu: false, jobs: 1 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--chapters') opts.chapters = argv[++i];
    else if (a === '--only') opts.only = argv[++i];
    else if (a === '--fps') opts.fps = Number(argv[++i]);
    else if (a === '--crf') opts.crf = Number(argv[++i]);
    else if (a === '--vo') opts.vo = argv[++i];
    else if (a === '--frames') opts.frames = Number(argv[++i]);
    else if (a === '--start-frame') opts.startFrame = Number(argv[++i]);
    else if (a === '--end-frame') opts.endFrame = Number(argv[++i]);
    else if (a === '--jobs') opts.jobs = Math.max(1, Math.floor(Number(argv[++i]) || 1));
    else if (a === '--gpu') opts.gpu = true;
    else if (a === '--lossless-png') opts.losslessPng = true;
    else opts.pos.push(a);
  }
  return opts;
}

async function renderOne({ htmlPath, outMp4, fps, crf, voPath, exactFrames, startFrame = 0, endFrame = null, losslessPng, gpu }) {
  const absHtml = path.resolve(htmlPath);
  const absOut = path.resolve(outMp4);
  const tag = path.basename(absHtml, '.html');
  await mkdir(path.dirname(absOut), { recursive: true });

  const cdp = await launchCdp({ width: 1920, height: 1080, gpu });
  try {
    await cdp.navigate(pathToFileURL(absHtml).href + '?clean=1');
    await cdp.waitOpenerReady();

    const info = JSON.parse(await cdp.evalJs(
      `JSON.stringify({ W: window.OPENER.W || 1920, H: window.OPENER.H || 1080, DUR: window.OPENER.DURATION || 15 })`
    ));
    await cdp.setViewport(info.W, info.H);

    const totalFrames = exactFrames ? Math.round(exactFrames) : Math.round(info.DUR * fps);
    const fStart = Math.max(0, Math.min(totalFrames, Math.floor(Number(startFrame) || 0)));
    const fEnd = endFrame != null ? Math.max(fStart, Math.min(totalFrames, Math.floor(Number(endFrame)))) : totalFrames;
    const renderCount = fEnd - fStart;
    const exactDur = (renderCount / fps).toFixed(6);
    const inCodec = losslessPng ? 'png' : 'mjpeg';
    console.log(`Rendering ${path.basename(absHtml)} -> ${absOut} (${info.W}x${info.H}, frames ${fStart}..${fEnd} (${renderCount}) @ ${fps}fps = ${exactDur}s, ${inCodec})`);

    const ffArgs = [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', inCodec,
      '-framerate', String(fps),
      '-i', '-'
    ];
    if (voPath) {
      ffArgs.push('-i', path.resolve(voPath));
    }

    const vf = losslessPng
      ? 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
      : 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p';

    ffArgs.push(
      '-map', '0:v:0',
      ...(voPath ? ['-map', '1:a:0'] : []),
      '-vf', vf,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', String(crf),
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv',
      '-colorspace', 'bt709',
      '-color_primaries', 'bt709',
      '-color_trc', 'bt709',
      '-r', String(fps),
      '-frames:v', String(renderCount)
    );
    if (voPath) {
      ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', exactDur);
    }
    ffArgs.push('-movflags', '+faststart', absOut);

    const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', d => { ffErr += d.toString(); });
    const ffDone = new Promise((res, rej) => {
      ff.on('close', code => code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}:\n${ffErr.slice(-900)}`)));
    });

    const t0 = Date.now();
    for (let i = fStart; i < fEnd; i++) {
      const t = i / fps;
      await cdp.evalJs(
        `(async()=>{ if (window.OPENER.seekFrame) { await window.OPENER.seekFrame(${t}); window.OPENER.seek(${t}); } else { window.OPENER.seek(${t}); } await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); })()`,
        true
      );
      const buf = losslessPng ? await cdp.screenshotPng() : await cdp.screenshotJpeg(96);
      if (!ff.stdin.write(buf)) {
        await new Promise(r => ff.stdin.once('drain', r));
      }
      const doneCount = i - fStart + 1;
      if (doneCount % (fps * 5) === 0 || i + 1 === fEnd) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`  [${tag}] ${doneCount}/${renderCount} frames (${t.toFixed(2)}s) [${elapsed}s]`);
      }
    }

    ff.stdin.end();
    await ffDone;
    if (cdp.errors.length) {
      console.warn('PAGE_ERRORS:', JSON.stringify(cdp.errors));
    }
    console.log('RENDER_OK:', absOut);
  } finally {
    await cdp.close();
  }
}

const opts = parseArgs(process.argv.slice(2));

if (opts.chapters) {
  const chapPath = path.resolve(opts.chapters);
  const baseDir = path.dirname(chapPath);
  const data = JSON.parse(await readFile(chapPath, 'utf8'));
  const fps = data.fps || opts.fps;
  const list = opts.only ? data.chapters.filter(c => c.id === opts.only) : data.chapters;
  if (!list.length) {
    console.error('Bab tidak ditemukan di chapters.json:', opts.only || '(kosong)');
    process.exit(1);
  }
  let nextIdx = 0;
  const workerCount = Math.min(opts.jobs, list.length);
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextIdx < list.length) {
      const ch = list[nextIdx++];
      await renderOne({
        htmlPath: path.resolve(baseDir, ch.html),
        outMp4: path.resolve(baseDir, ch.out),
        fps,
        crf: opts.crf,
        voPath: null,
        exactFrames: ch.exactFrames,
        losslessPng: opts.losslessPng,
        gpu: opts.gpu
      });
    }
  }));
} else {
  const [htmlPath, outMp4] = opts.pos;
  if (!htmlPath || !outMp4) {
    console.error('Pakai: node studio/engine/render.mjs <file.html> <out.mp4> [--fps 30] [--vo assets/vo.wav]');
    process.exit(1);
  }
  await renderOne({
    htmlPath,
    outMp4,
    fps: opts.fps,
    crf: opts.crf,
    voPath: opts.vo,
    exactFrames: opts.frames,
    startFrame: opts.startFrame,
    endFrame: opts.endFrame,
    losslessPng: opts.losslessPng,
    gpu: opts.gpu
  });
}

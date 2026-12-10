/* =========================================================================
   TTS Fallback Engine (studio/engine/tts.mjs) — Zero external npm deps.
   Urutan fallback ketat: ElevenLabs -> Cartesia -> Google Gemini TTS (Zephyr)
   Normalisasi output via FFmpeg ke WAV 48kHz mono pcm_s16le + loudnorm -16 LUFS.

   Pakai:
     node studio/engine/tts.mjs <input.txt> <out.wav> [--provider elevenlabs|cartesia|google] [--no-loudnorm]
     node studio/engine/tts.mjs --text "Kalimat tes." --out .tmp/test.wav [--provider cartesia]
     node studio/engine/tts.mjs --dry-run
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadEnv } from './lib/env.mjs';

loadEnv();

const PROVIDERS = ['elevenlabs', 'cartesia', 'google'];

function parseArgs(argv) {
  const opts = { pos: [], loudnorm: true, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--provider') opts.provider = (argv[++i] || '').toLowerCase();
    else if (a === '--text') opts.text = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--no-loudnorm') opts.loudnorm = false;
    else if (a === '--dry-run') opts.dryRun = true;
    else opts.pos.push(a);
  }
  return opts;
}

function getProviderReadiness() {
  return {
    elevenlabs: Boolean((process.env.ELEVENLABS_RAW_KEY || process.env.ELEVENLABS_API_KEY) && process.env.ELEVENLABS_VOICE_ID),
    cartesia: Boolean(process.env.CARTESIA_API_KEY && process.env.CARTESIA_VOICE_ID),
    google: Boolean(process.env.GOOGLE_TTS_API_KEY),
  };
}

async function synthElevenLabs(text) {
  const apiKey = process.env.ELEVENLABS_RAW_KEY || process.env.ELEVENLABS_API_KEY;
  const configuredVoice = process.env.ELEVENLABS_VOICE_ID;
  const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';
  if (!apiKey || !configuredVoice) throw new Error('ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID belum diisi.');

  const voicesToTry = [...new Set([configuredVoice, 'JBFqnCBsd6RMkjVDRZzb'])];
  let lastErr = null;
  for (let i = 0; i < voicesToTry.length; i++) {
    const voiceId = voicesToTry[i];
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
      signal: AbortSignal.timeout(60000),
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 512) throw new Error(`Audio terlalu kecil (${buf.length} bytes).`);
      return { buf, ext: 'mp3', rawPcm: false };
    }
    const body = await res.text().catch(() => '');
    lastErr = new Error(`HTTP ${res.status}: ${body.slice(0, 300)}`);
    if (res.status === 402 && /paid_plan_required|library voices/i.test(body) && i + 1 < voicesToTry.length) {
      console.warn(`[tts] ElevenLabs voice ${voiceId} butuh paket berbayar, fallback ke premade voice ${voicesToTry[i + 1]}...`);
      continue;
    }
    break;
  }
  throw lastErr;
}

async function synthCartesia(text) {
  const apiKey = process.env.CARTESIA_API_KEY;
  const voiceId = process.env.CARTESIA_VOICE_ID;
  const version = process.env.CARTESIA_VERSION || '2026-08-14';
  const configuredModel = process.env.CARTESIA_MODEL_ID || 'sonic-3';
  if (!apiKey || !voiceId) throw new Error('CARTESIA_API_KEY / CARTESIA_VOICE_ID belum diisi.');

  const modelsToTry = [...new Set([configuredModel, 'sonic-3', 'sonic-2'])];
  let lastErr = null;
  for (const modelId of modelsToTry) {
    const res = await fetch('https://api.cartesia.ai/tts/bytes', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Cartesia-Version': version,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model_id: modelId,
        transcript: text,
        voice: { mode: 'id', id: voiceId },
        language: 'id',
        output_format: { container: 'wav', encoding: 'pcm_s16le', sample_rate: 44100 },
      }),
      signal: AbortSignal.timeout(60000),
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 512) throw new Error(`Audio terlalu kecil (${buf.length} bytes).`);
      return { buf, ext: 'wav', rawPcm: false, modelId };
    }
    const body = await res.text().catch(() => '');
    lastErr = new Error(`HTTP ${res.status} (${modelId}): ${body.slice(0, 300)}`);
    if (res.status !== 400 && res.status !== 404) break;
  }
  throw lastErr;
}

async function synthGoogleGemini(text) {
  const apiKey = process.env.GOOGLE_TTS_API_KEY;
  const voiceName = process.env.GOOGLE_TTS_VOICE || 'Zephyr';
  const model = process.env.GOOGLE_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
  if (!apiKey) throw new Error('GOOGLE_TTS_API_KEY belum diisi.');

  const endpoints = apiKey.startsWith('AQ.')
    ? [
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${encodeURIComponent(model)}:generateContent`,
      ]
    : [
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      ];

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text:
              'Bacakan naskah bahasa Indonesia berikut dengan gaya narator dokumenter sejarah yang tenang, artikulasi jelas, dan tempo alami. Jangan tambahkan kata pengantar atau komentar apa pun:\n\n' +
              text,
          },
        ],
      },
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  };

  let lastErr = null;
  for (const url of endpoints) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(90000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      lastErr = new Error(`HTTP ${res.status} (${new URL(url).host}): ${body.slice(0, 300)}`);
      continue;
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find(p => p?.inlineData?.data);
    if (!audioPart) {
      lastErr = new Error('Respon Gemini tidak berisi inlineData audio.');
      continue;
    }
    const buf = Buffer.from(audioPart.inlineData.data, 'base64');
    if (buf.length < 512) {
      lastErr = new Error(`Audio terlalu kecil (${buf.length} bytes).`);
      continue;
    }
    const mime = String(audioPart.inlineData.mimeType || '');
    const isWav = buf.slice(0, 4).toString('ascii') === 'RIFF';
    const rateMatch = mime.match(/rate=(\d+)/i);
    const pcmRate = rateMatch ? Number(rateMatch[1]) : 24000;
    return { buf, ext: isWav ? 'wav' : 'pcm', rawPcm: !isWav, pcmRate, mime };
  }
  throw lastErr;
}

function normalizeToWav(inFile, outWav, { rawPcm, pcmRate, loudnorm }) {
  const args = ['-y'];
  if (rawPcm) {
    args.push('-f', 's16le', '-ar', String(pcmRate || 24000), '-ac', '1');
  }
  args.push('-i', inFile);
  if (loudnorm) {
    args.push('-af', 'loudnorm=I=-16:TP=-1.5:LRA=11');
  }
  args.push('-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', outWav);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`ffmpeg normalisasi WAV gagal:\n${(r.stderr || '').slice(-800)}`);
  }
}

function probeDuration(wavPath) {
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath],
    { encoding: 'utf8' }
  );
  if (r.status !== 0) throw new Error(`ffprobe gagal: ${r.stderr}`);
  return Number(Number(r.stdout.trim()).toFixed(3));
}

const SYNTH_MAP = {
  elevenlabs: synthElevenLabs,
  cartesia: synthCartesia,
  google: synthGoogleGemini,
};

const opts = parseArgs(process.argv.slice(2));
const chain = opts.provider ? [opts.provider] : PROVIDERS;

if (opts.provider && !SYNTH_MAP[opts.provider]) {
  console.error(`Provider tidak dikenal: ${opts.provider}. Pilih: ${PROVIDERS.join(', ')}`);
  process.exit(1);
}

if (opts.dryRun) {
  console.log(
    JSON.stringify(
      {
        mode: 'dry-run',
        chain,
        configured: getProviderReadiness(),
        loudnorm: opts.loudnorm,
      },
      null,
      2
    )
  );
  process.exit(0);
}

const inputPath = opts.pos[0];
const outPath = opts.out || (opts.text ? opts.pos[0] : opts.pos[1]);
if ((!opts.text && !inputPath) || !outPath) {
  console.error('Pakai: node studio/engine/tts.mjs <input.txt> <out.wav> [--provider elevenlabs|cartesia|google] [--dry-run]');
  console.error('Atau : node studio/engine/tts.mjs --text "Teks" --out <out.wav>');
  process.exit(1);
}

const rawText = opts.text ? opts.text : await readFile(path.resolve(inputPath), 'utf8');
const text = rawText.replace(/\s+/g, ' ').trim();
if (!text) {
  console.error('Teks VO kosong.');
  process.exit(1);
}

const absOut = path.resolve(outPath);
await mkdir(path.dirname(absOut), { recursive: true });

const errors = [];
let result = null;
let usedProvider = null;

for (const name of chain) {
  try {
    console.error(`[tts] Mencoba provider: ${name} (${text.length} karakter)...`);
    result = await SYNTH_MAP[name](text);
    usedProvider = name;
    break;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[tts] Provider ${name} gagal: ${msg}`);
    errors.push({ provider: name, error: msg });
  }
}

if (!result) {
  console.error('TTS_FAILED:', JSON.stringify(errors, null, 2));
  process.exit(1);
}

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'bm-tts-'));
try {
  const rawFile = path.join(tmpDir, `raw.${result.ext}`);
  await writeFile(rawFile, result.buf);
  normalizeToWav(rawFile, absOut, {
    rawPcm: result.rawPcm,
    pcmRate: result.pcmRate,
    loudnorm: opts.loudnorm,
  });
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}

const durationSec = probeDuration(absOut);
console.log(
  'TTS_OK',
  JSON.stringify({
    provider: usedProvider,
    outFile: absOut,
    durationSec,
    chars: text.length,
    fallbacksFailed: errors,
  })
);

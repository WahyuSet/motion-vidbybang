/* =========================================================================
   Visual Gate & Asset Triage CLI (snap.mjs)
   Mode 1 (Visual Gate):
     node studio/engine/snap.mjs <file.html> <outDir> <t1> <t2> ... [--safezone] [--sheet]
   Mode 2 (Asset Triage Contact Sheet):
     node studio/engine/snap.mjs --assets <assetsDir> <outSheet.png>
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

const args = process.argv.slice(2);

if (args[0] === '--assets') {
  const assetsDir = path.resolve(args[1] || '');
  const outPng = path.resolve(args[2] || 'assets-sheet.png');
  if (!args[1]) {
    console.error('Pakai: node studio/engine/snap.mjs --assets <assetsDir> <outSheet.png>');
    process.exit(1);
  }
  await runAssetTriage(assetsDir, outPng);
  process.exit(0);
}

const flags = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
const [htmlFile, outDir, ...rawTimes] = pos;

if (!htmlFile || !outDir || !rawTimes.length) {
  console.error('Pakai: node studio/engine/snap.mjs <file.html> <outDir> <t1> <t2> ... [--safezone] [--sheet]');
  process.exit(1);
}

const safezone = flags.has('--safezone');
const makeSheet = flags.has('--sheet');
const absHtml = path.resolve(htmlFile);
const absOut = path.resolve(outDir);
await mkdir(absOut, { recursive: true });

const cdp = await launchCdp({ width: 1920, height: 1080, gpu: false });
try {
  const query = safezone ? '?clean=1&safezone=1' : '?clean=1';
  await cdp.navigate(pathToFileURL(absHtml).href + query);
  await cdp.waitOpenerReady();

  const meta = JSON.parse(await cdp.evalJs(
    `JSON.stringify({ W: window.OPENER.W || 1920, H: window.OPENER.H || 1080, imgs: [...document.images].map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, h: i.naturalHeight })), vids: [...document.querySelectorAll('video')].map(v => ({ src: v.getAttribute('src'), ok: v.readyState >= 2, w: v.videoWidth, h: v.videoHeight, dur: Number((v.duration || 0).toFixed(2)) })) })`
  ));
  await cdp.setViewport(meta.W, meta.H);

  const shotPaths = [];
  for (const ts of rawTimes) {
    const t = Number(ts);
    await cdp.evalJs(
      `(async()=>{ if (window.OPENER.seekFrame) { await window.OPENER.seekFrame(${t}); window.OPENER.seek(${t}); } else { window.OPENER.seek(${t}); } await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); })()`,
      true
    );
    const buf = await cdp.screenshotPng();
    const fn = `t${t.toFixed(2).replace('.', '_')}.png`;
    const fp = path.join(absOut, fn);
    await writeFile(fp, buf);
    shotPaths.push(fp);
    process.stdout.write(`${t}s `);
  }
  console.log('');
  console.log('STAGE:', `${meta.W}x${meta.H}`, safezone ? '[SAFEZONE ON]' : '');
  console.log('IMAGES:', JSON.stringify(meta.imgs));
  if (meta.vids.length) console.log('VIDEOS:', JSON.stringify(meta.vids));
  console.log('ERRORS:', JSON.stringify(cdp.errors));

  if (makeSheet && shotPaths.length > 0) {
    const sheetPath = path.join(absOut, 'contact-sheet.png');
    buildContactSheet(shotPaths, meta.W, meta.H, sheetPath);
    console.log('SHEET:', sheetPath);
  }
} finally {
  await cdp.close();
}

function buildContactSheet(files, stageW, stageH, outPath) {
  const cols = Math.min(files.length, stageH > stageW ? 4 : 2);
  const rows = Math.ceil(files.length / cols);
  const tw = stageH > stageW ? 450 : 960;
  const th = stageH > stageW ? 800 : 540;
  const ffArgs = ['-y'];
  for (const f of files) ffArgs.push('-i', f);
  const streams = files.map((_, i) => `[v${i}]`).join('');
  const scaled = files.map((_, i) => `[${i}:v]scale=${tw}:${th}[v${i}]`).join(';');
  ffArgs.push(
    '-filter_complex', `${scaled};${streams}concat=n=${files.length}:v=1:a=0,tile=${cols}x${rows}:padding=8:color=0x0D1117`,
    '-frames:v', '1',
    outPath
  );
  const r = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`Gagal membuat contact sheet:\n${r.stderr}`);
  }
}

async function runAssetTriage(assetsDir, outPng) {
  const entries = (await readdir(assetsDir)).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  if (!entries.length) {
    console.log('Tidak ada file gambar di:', assetsDir);
    return;
  }
  await mkdir(path.dirname(outPng), { recursive: true });
  const cols = Math.min(4, entries.length);
  const rows = Math.ceil(entries.length / cols);
  const cardW = 440, cardH = 340, pad = 20;
  const W = cols * (cardW + pad) + pad;
  const H = rows * (cardH + pad) + pad + 56;

  const cardsHtml = entries.map(name => {
    const u = pathToFileURL(path.join(assetsDir, name)).href;
    return `<div class="c"><div class="imgw"><img src="${u}" alt="${name}"></div><div class="m"><span class="fn">${name}</span><span class="sz">...</span></div></div>`;
  }).join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0D1117;color:#F0ECE2;font:14px Consolas,monospace;padding:${pad}px}
    h1{font-size:20px;margin-bottom:16px;color:#E2A83B;letter-spacing:.06em}
    .g{display:grid;grid-template-columns:repeat(${cols},${cardW}px);gap:${pad}px}
    .c{background:#151D28;border:1px solid rgba(240,236,226,.22);display:flex;flex-direction:column;height:${cardH}px}
    .imgw{flex:1;overflow:hidden;display:grid;place-items:center;background:#080B10}
    .imgw img{max-width:100%;max-height:100%;object-fit:contain}
    .m{padding:8px 12px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(240,236,226,.14);font-size:13px}
    .sz{color:#E2A83B}
  </style></head><body><h1>ASSET TRIAGE (${entries.length} GAMBAR) · ${assetsDir}</h1><div class="g">${cardsHtml}</div>
  <script>
    window.addEventListener('load',()=>{
      document.querySelectorAll('.c').forEach(c=>{
        const im=c.querySelector('img');
        c.querySelector('.sz').textContent=im.naturalWidth+'x'+im.naturalHeight;
      });
      window.__TRIAGE_READY=true;
    });
  </script></body></html>`;

  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'bm-triage-'));
  const tmpHtml = path.join(tmpDir, 'triage.html');
  await writeFile(tmpHtml, html, 'utf8');

  const cdp = await launchCdp({ width: W, height: H, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(tmpHtml).href);
    for (let i = 0; i < 60; i++) {
      if (await cdp.evalJs(`Boolean(window.__TRIAGE_READY)`)) break;
      await new Promise(r => setTimeout(r, 150));
    }
    const buf = await cdp.screenshotPng();
    await writeFile(outPng, buf);
    console.log(`ASSET_TRIAGE_OK (${entries.length} images) -> ${outPng}`);
  } finally {
    await cdp.close();
    await rm(tmpDir, { recursive: true, force: true });
  }
}

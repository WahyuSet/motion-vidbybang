/* =========================================================================
   Thumbnail 16:9 & Cover Short 9:16 Generator (render-thumb.mjs)
   Palet 3: Tengah Malam & Amber (Midnight Archival)
   Pakai:
     node studio/engine/render-thumb.mjs <thumb.json>
   ========================================================================= */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

const cfgArg = process.argv[2];
if (!cfgArg) {
  console.error('Pakai: node studio/engine/render-thumb.mjs <thumb.json>');
  process.exit(1);
}

const cfgPath = path.resolve(cfgArg);
const baseDir = path.dirname(cfgPath);
const cfg = JSON.parse(await readFile(cfgPath, 'utf8'));

const relUrl = p => pathToFileURL(path.isAbsolute(p) ? p : path.resolve(baseDir, p)).href;
const relOut = p => path.isAbsolute(p) ? p : path.resolve(baseDir, p);

const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const heroUrl = relUrl(cfg.heroImage);
const bgLeftUrl = cfg.bgLeftImage ? relUrl(cfg.bgLeftImage) : heroUrl;
const lines = cfg.titleLines || ['JUDUL', 'UTAMA'];
const hlText = cfg.highlightLine || 'SOROTAN?!';
const tag16 = cfg.tag16 || cfg.tag || 'SEJARAH';
const tag9 = cfg.tag9 || cfg.tag || 'SEJARAH';
const stamp = cfg.stamp || '';
const b16 = cfg.bracket16 || { left: 762, top: 162, width: 270, height: 290 };
const b9 = cfg.bracket9 || { left: 290, top: 500, width: 455, height: 495 };
const heroPos = cfg.heroPosition || '48% 36%';

function buildHtml(mode) {
  const titleHtml = lines.map(esc).join('<br>') + `<br><span class="hl">${esc(hlText)}</span>`;
  const stampHtml = stamp ? `<div class="stamp">${esc(stamp)}</div>` : '';

  const body = mode === '9x16'
    ? `<div class="t9">
         <img class="bg-top" src="${heroUrl}" alt="" style="object-position:${heroPos}">
         <div class="grad"></div><div class="grain"></div>
         <div class="tag">${esc(tag9)}</div>
         <svg class="bracket" style="left:${b9.left}px;top:${b9.top}px;width:${b9.width}px;height:${b9.height}px" viewBox="0 0 360 390" fill="none">
           <path d="M12 85 L12 12 L85 12 M275 12 L348 12 L348 85 M348 305 L348 378 L275 378 M85 378 L12 378 L12 305" stroke="#E2A83B" stroke-width="10" stroke-linecap="round"/>
         </svg>
         <div class="title">${titleHtml}</div>
         ${stampHtml}
       </div>`
    : `<div class="t16">
         <img class="bg-left" src="${bgLeftUrl}" alt="">
         <img class="bg-right" src="${heroUrl}" alt="" style="object-position:${heroPos}">
         <div class="grad"></div><div class="grain"></div>
         <div class="tag">${esc(tag16)}</div>
         <div class="title">${titleHtml}</div>
         ${stampHtml}
         <svg class="bracket" style="left:${b16.left}px;top:${b16.top}px;width:${b16.width}px;height:${b16.height}px;overflow:visible" viewBox="0 0 270 290" fill="none">
           <path d="M10 68 L10 10 L68 10 M202 10 L260 10 L260 68 M260 222 L260 280 L202 280 M68 280 L10 280 L10 222" stroke="#E2A83B" stroke-width="8" stroke-linecap="round"/>
           <path d="M-190 270 Q-85 245 -20 175" stroke="#E2A83B" stroke-width="7" stroke-dasharray="14 10" stroke-linecap="round"/>
           <path d="M-46 176 L-16 170 L-22 199" stroke="#E2A83B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
         </svg>
       </div>`;

  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0D1117;overflow:hidden;font-family:"Barlow Condensed",sans-serif;color:#F0ECE2}
    .grain{position:absolute;inset:0;pointer-events:none;opacity:.15;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E")}
    .t16{position:relative;width:1280px;height:720px;overflow:hidden;background:#0D1117}
    .t16 .bg-left{position:absolute;left:0;top:0;width:54%;height:100%;object-fit:cover;object-position:50% 35%;filter:brightness(.34) contrast(1.16) saturate(.55)}
    .t16 .bg-right{position:absolute;right:0;top:0;width:56%;height:100%;object-fit:cover;mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 100%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 100%);filter:contrast(1.14) saturate(1.08)}
    .t16 .grad{position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,17,23,.94) 0%,rgba(21,29,40,.78) 44%,rgba(13,17,23,.14) 76%,rgba(13,17,23,.42) 100%),radial-gradient(65% 85% at 74% 46%,transparent 35%,rgba(4,7,12,.64) 100%)}
    .t16 .tag{position:absolute;left:56px;top:50px;font-family:"IBM Plex Mono",monospace;font-weight:600;font-size:26px;letter-spacing:.12em;background:#D94632;color:#F0ECE2;padding:8px 18px;box-shadow:0 8px 24px rgba(217,70,50,.36)}
    .t16 .title{position:absolute;left:56px;top:126px;font-weight:900;font-size:136px;line-height:.88;letter-spacing:-.015em;text-transform:uppercase;text-shadow:0 10px 34px rgba(0,0,0,.85)}
    .t16 .hl{display:inline-block;background:#E2A83B;color:#0D1117;padding:4px 20px 8px;margin-top:8px;text-shadow:none;box-shadow:0 12px 32px rgba(0,0,0,.6)}
    .t16 .stamp{position:absolute;left:58px;bottom:48px;border:6px solid #D94632;color:#D94632;background:rgba(13,17,23,.88);font-weight:800;font-size:44px;letter-spacing:.06em;padding:8px 22px;transform:rotate(-3deg);box-shadow:0 10px 28px rgba(0,0,0,.6)}
    .t16 .bracket{position:absolute}
    .t9{position:relative;width:1080px;height:1920px;overflow:hidden;background:#0D1117}
    .t9 .bg-top{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.14) saturate(1.06) brightness(.84)}
    .t9 .grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,23,.86) 0%,rgba(13,17,23,.28) 24%,rgba(13,17,23,.16) 48%,rgba(13,17,23,.86) 74%,rgba(13,17,23,.96) 100%)}
    .t9 .tag{position:absolute;left:50%;top:390px;transform:translateX(-50%);font-family:"IBM Plex Mono",monospace;font-weight:600;font-size:34px;letter-spacing:.12em;background:#D94632;color:#F0ECE2;padding:12px 28px;white-space:nowrap;box-shadow:0 10px 30px rgba(217,70,50,.4)}
    .t9 .bracket{position:absolute}
    .t9 .title{position:absolute;left:60px;right:60px;top:1025px;text-align:center;font-weight:900;font-size:144px;line-height:.90;letter-spacing:-.015em;text-transform:uppercase;text-shadow:0 12px 40px rgba(0,0,0,.92)}
    .t9 .hl{display:inline-block;background:#E2A83B;color:#0D1117;padding:6px 26px 12px;margin-top:12px;text-shadow:none;box-shadow:0 14px 36px rgba(0,0,0,.65)}
    .t9 .stamp{position:absolute;left:50%;top:1485px;transform:translateX(-50%) rotate(-3deg);border:7px solid #D94632;color:#D94632;background:rgba(13,17,23,.90);font-weight:800;font-size:56px;letter-spacing:.06em;padding:10px 30px;white-space:nowrap;box-shadow:0 12px 34px rgba(0,0,0,.65)}
  </style></head><body>${body}</body></html>`;
}

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'bm-thumb-'));
const cdp = await launchCdp({ width: 1280, height: 720, gpu: false });
try {
  const jobs = [];
  if (cfg.out16) jobs.push({ mode: '16x9', w: 1280, h: 720, out: relOut(cfg.out16) });
  if (cfg.out9) jobs.push({ mode: '9x16', w: 1080, h: 1920, out: relOut(cfg.out9) });

  for (const job of jobs) {
    await mkdir(path.dirname(job.out), { recursive: true });
    const tmpHtml = path.join(tmpDir, `thumb-${job.mode}.html`);
    await writeFile(tmpHtml, buildHtml(job.mode), 'utf8');
    await cdp.setViewport(job.w, job.h);
    await cdp.navigate(pathToFileURL(tmpHtml).href);
    for (let i = 0; i < 60; i++) {
      const ok = await cdp.evalJs(`document.fonts.status === 'loaded' && [...document.images].length > 0 && [...document.images].every(im => im.complete && im.naturalWidth > 0)`);
      if (ok) break;
      await new Promise(r => setTimeout(r, 150));
    }
    await new Promise(r => setTimeout(r, 150));
    const buf = await cdp.screenshotPng();
    await writeFile(job.out, buf);
    console.log(`THUMB_OK (${job.mode} ${job.w}x${job.h}) -> ${job.out}`);
  }
} finally {
  await cdp.close();
  await rm(tmpDir, { recursive: true, force: true });
}

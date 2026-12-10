/* =========================================================================
   Verifikasi Presisi 14 Layout Jejakala (verify-layouts.mjs)
   Menguji:
   1. Anti-PPT & kebersihan kode (0 <section>, 0 .scene, 0 em dash, 0 random/Date.now)
   2. Kelengkapan 14 layout di catalog-16x9.html & catalog-9x16.html
   3. Font >= 30px (HTML & SVG), bebas Safe Zone, bebas Watermark, bebas tabrakan Subtitle
   4. Determinisme timeline saat scrub acak (maju-mundur)
   5. Integrasi real H.264 <video> + kit.clip({ tcSel }) + seekFrame()
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

const ROOT = process.cwd();
const STYLE_DIR = path.join(ROOT, 'studio', 'styles', 'jurnalisme-visual');

const EXPECTED_LAYOUTS = [
  'dossier-split',
  'hero-bleed',
  'split-vs',
  'doc-redact',
  'evidence-board',
  'timeline-track',
  'map-tactical',
  'stat-compare',
  'scale-grid',
  'quote-profile',
  'clip-letterbox',
  'clip-editorial-split',
  'clip-annotated',
  'clip-dual-compare',
  'line-chart'
];

const SNAP_TIMES = [2.2, 5.2, 8.2, 11.2, 14.2, 17.2, 20.2, 23.2, 26.2, 29.2, 32.2, 35.2, 38.2, 41.2, 44.2];

function assert(cond, msg) {
  if (!cond) throw new Error(`VERIFY_FAIL: ${msg}`);
}

async function checkStaticHygiene() {
  const files = [
    path.join(STYLE_DIR, 'tokens.css'),
    path.join(STYLE_DIR, 'layouts.css'),
    path.join(STYLE_DIR, 'catalog-timeline.js'),
    path.join(STYLE_DIR, 'catalog-16x9.html'),
    path.join(STYLE_DIR, 'catalog-9x16.html'),
    path.join(STYLE_DIR, 'starter-16x9.html'),
    path.join(STYLE_DIR, 'starter-9x16.html'),
    path.join(ROOT, 'studio', 'engine', 'svg-kit.js'),
    path.join(ROOT, 'studio', 'engine', 'motion-kit.js')
  ];
  const strictEmDashFiles = new Set(['layouts.css', 'catalog-timeline.js', 'catalog-16x9.html', 'catalog-9x16.html', 'starter-16x9.html', 'starter-9x16.html', 'svg-kit.js']);

  for (const fp of files) {
    const txt = await readFile(fp, 'utf8');
    const rel = path.relative(ROOT, fp);
    if (strictEmDashFiles.has(path.basename(fp))) {
      assert(!/\u2014/.test(txt), `${rel} mengandung em dash (\\u2014)`);
    }
    if (fp.endsWith('.html') || fp.endsWith('.js')) {
      assert(!/Date\.now\s*\(|Math\.random\s*\(/.test(txt), `${rel} mengandung Date.now()/Math.random()`);
    }
    if (fp.endsWith('.html')) {
      assert(!/<section[\s>]/i.test(txt), `${rel} mengandung tag <section>`);
      assert(!/class\s*=\s*["'][^"']*\bscene\b/i.test(txt), `${rel} mengandung class="scene"`);
    }
  }

  for (const cat of ['catalog-16x9.html', 'catalog-9x16.html']) {
    const html = await readFile(path.join(STYLE_DIR, cat), 'utf8');
    for (const id of EXPECTED_LAYOUTS) {
      assert(html.includes(`ly-${id}`), `${cat} kehilangan layout ly-${id}`);
    }
  }
  console.log('STATIC_HYGIENE_OK: 9 berkas bersih, 15 layout lengkap di 16x9 & 9x16');
}

async function auditCatalogRuntime(htmlFile, expectW, expectH) {
  const absHtml = path.resolve(htmlFile);
  const cdp = await launchCdp({ width: expectW, height: expectH, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(absHtml).href + '?clean=1&safezone=1');
    await cdp.waitOpenerReady();

    const meta = JSON.parse(await cdp.evalJs(`JSON.stringify({ W: window.OPENER.W, H: window.OPENER.H, DUR: window.OPENER.DURATION, imgs: [...document.images].map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, h: i.naturalHeight })) })`));
    assert(meta.W === expectW && meta.H === expectH, `${path.basename(htmlFile)} ukuran ${meta.W}x${meta.H} != ${expectW}x${expectH}`);
    assert(meta.imgs.length >= 1 && meta.imgs.every(i => i.ok), `${path.basename(htmlFile)} gambar peta baseplate gagal dimuat: ${JSON.stringify(meta.imgs)}`);
    await cdp.setViewport(meta.W, meta.H);

    const forwardSnapshots = {};

    for (let i = 0; i < SNAP_TIMES.length; i++) {
      const t = SNAP_TIMES[i];
      const slotId = `s${i + 1}`;
      await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); })()`, true);

      const report = JSON.parse(await cdp.evalJs(`(() => {
        const slot = document.getElementById('${slotId}');
        const wm = document.querySelector('.wm-brand');
        const sz = document.querySelector('.safezone-bottom');
        const sub = document.getElementById('sub');
        const wmR = wm ? wm.getBoundingClientRect() : null;
        const szR = sz ? sz.getBoundingClientRect() : null;
        const subR = sub ? sub.getBoundingClientRect() : null;
        const subOp = sub ? parseFloat(getComputedStyle(sub).opacity) : 0;

        function hits(a, b, pad = 2) {
          if (!a || !b) return false;
          return a.left < (b.right - pad) && a.right > (b.left + pad) && a.top < (b.bottom - pad) && a.bottom > (b.top + pad);
        }

        const issues = [];
        if (subOp < 0.95) issues.push('Subtitle tidak tampil penuh (opacity=' + subOp + ')');
        if (subR && szR && subR.bottom > szR.top + 1) issues.push('Subtitle masuk safezone: ' + Math.round(subR.bottom) + ' > ' + Math.round(szR.top));

        const stageW = ${expectW};
        const stageH = ${expectH};
        const items = [...slot.querySelectorAll('*')];
        for (const el of items) {
          if (el.closest('.bleed-wrap') || el.classList.contains('ly-pad')) continue;
          const st = getComputedStyle(el);
          if (st.display === 'none' || parseFloat(st.opacity) === 0) continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;

          // Cek batas horizontal layar dan batas atas/bawah aman untuk elemen non-SVG-wire
          if (!el.closest('svg') || el.tagName.toLowerCase() === 'svg') {
            if (r.left < -2 || r.right > stageW + 2) {
              issues.push('Keluar layar X (' + (el.id || el.className) + '): ' + Math.round(r.left) + '..' + Math.round(r.right));
            }
            if (r.top < -2 || r.bottom > stageH + 2) {
              issues.push('Keluar layar Y (' + (el.id || el.className) + '): ' + Math.round(r.top) + '..' + Math.round(r.bottom));
            }
          }

          // Cek tabrakan elemen spesifik dengan watermark, safezone, dan subtitle
          const isLeafBox = el.classList.contains('cut') || el.classList.contains('dossier') ||
            el.classList.contains('counter-box') || el.classList.contains('stamp') ||
            el.classList.contains('strip') || el.classList.contains('name') ||
            el.classList.contains('credit') || el.classList.contains('line') ||
            el.classList.contains('doc-sheet') || el.classList.contains('board-node') ||
            el.classList.contains('board-rel') || el.classList.contains('tl-card') ||
            el.classList.contains('map-box') || el.classList.contains('stat-row') ||
            el.classList.contains('scale-unit') || el.classList.contains('clip-tc') ||
            el.classList.contains('reticle') || el.classList.contains('lc-box');

          if (isLeafBox) {
            if (wmR && hits(r, wmR, 0)) issues.push('Menabrak watermark (' + (el.id || el.className) + ')');
            if (szR && r.bottom > szR.top - 1) issues.push('Masuk safezone (' + (el.id || el.className) + ' bottom=' + Math.round(r.bottom) + ', szTop=' + Math.round(szR.top) + ')');
            if (subR && subOp > 0.1 && hits(r, subR, 0)) issues.push('Menabrak subtitle (' + (el.id || el.className) + ' bottom=' + Math.round(r.bottom) + ', subTop=' + Math.round(subR.top) + ')');
          }

          // Cek ukuran font >= 30px pada node yang berisi teks langsung
          const hasDirectText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
          if (hasDirectText) {
            let fs = parseFloat(st.fontSize);
            if (el instanceof SVGTextContentElement) {
              const ctm = el.getScreenCTM();
              if (ctm) fs = fs * Math.hypot(ctm.a, ctm.b);
            }
            if (fs < 29.5) {
              issues.push('Font < 30px (' + fs.toFixed(1) + 'px di ' + (el.id || el.className) + ': ' + el.textContent.trim().slice(0, 24) + ')');
            }
          }
        }

        // Cek zero overlap antar node di evidence-board & timeline-track & split-vs
        const groups = ['.board-node, .board-rel, .board-headline', '.tl-card', '.vs-pane'];
        for (const sel of groups) {
          const nodes = [...slot.querySelectorAll(sel)].map(n => ({ id: n.id || n.className, r: n.getBoundingClientRect() }));
          for (let a = 0; a < nodes.length; a++) {
            for (let b = a + 1; b < nodes.length; b++) {
              if (hits(nodes[a].r, nodes[b].r, 4)) {
                issues.push('Tumpang tindih antar elemen (' + nodes[a].id + ' vs ' + nodes[b].id + ')');
              }
            }
          }
        }

        const stageTxt = document.getElementById('stage')?.innerText || '';
        if (/\u2014/.test(stageTxt)) issues.push('Teks layar mengandung em dash');

        return JSON.stringify({ slotId: '${slotId}', issues, rectTop: Math.round(slot.getBoundingClientRect().top), rectLeft: Math.round(slot.getBoundingClientRect().left) });
      })()`));

      assert(report.issues.length === 0, `${path.basename(htmlFile)} @ ${t}s (${slotId}):\n  - ${report.issues.join('\n  - ')}`);
      assert(Math.abs(report.rectLeft) <= 2 && Math.abs(report.rectTop) <= 2, `${path.basename(htmlFile)} @ ${t}s (${slotId}) kamera meleset: (${report.rectLeft}, ${report.rectTop})`);

      if (t === 11.2 || t === 20.2 || t === 23.2 || t === 44.2) {
        forwardSnapshots[t] = await cdp.evalJs(`JSON.stringify({
          worldTx: getComputedStyle(document.getElementById('world')).transform,
          s4Red: getComputedStyle(document.querySelector('#s4-red1 i')).transform,
          s7Head: document.getElementById('s7-head').getAttribute('transform'),
          s8Bar: getComputedStyle(document.getElementById('s8-bar2')).transform,
          s15ClipW: document.getElementById('s15-clip').getAttribute('width'),
          s15PeakOp: getComputedStyle(document.getElementById('s15-peak')).opacity
        })`);
      }
    }

    // Uji scrub deterministik acak: lompat ke 44.2 -> 0.5 -> cek kembali 11.2, 20.2, 23.2, 44.2
    await cdp.evalJs(`window.OPENER.seek(44.2); window.OPENER.seek(0.5);`);
    for (const t of [44.2, 20.2, 11.2, 23.2]) {
      await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); })()`, true);
      const back = await cdp.evalJs(`JSON.stringify({
        worldTx: getComputedStyle(document.getElementById('world')).transform,
        s4Red: getComputedStyle(document.querySelector('#s4-red1 i')).transform,
        s7Head: document.getElementById('s7-head').getAttribute('transform'),
        s8Bar: getComputedStyle(document.getElementById('s8-bar2')).transform,
        s15ClipW: document.getElementById('s15-clip').getAttribute('width'),
        s15PeakOp: getComputedStyle(document.getElementById('s15-peak')).opacity
      })`);
      assert(back === forwardSnapshots[t], `${path.basename(htmlFile)} non-deterministik saat scrub mundur ke ${t}s:\n  fwd=${forwardSnapshots[t]}\n  bak=${back}`);
    }

    assert(cdp.errors.length === 0, `${path.basename(htmlFile)} console errors: ${JSON.stringify(cdp.errors)}`);
    console.log(`CATALOG_OK (${path.basename(htmlFile)}, ${meta.W}x${meta.H}): 15/15 layout + peta baseplate + SVG Pro lulus geometri, font>=30px, safezone, watermark, & scrub deterministik`);
  } finally {
    await cdp.close();
  }
}

async function testRealVideoClipIntegration() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'jk-clip-test-'));
  try {
    const mp4Path = path.join(tmpDir, 'test-broll.mp4');
    const ff = spawnSync('ffmpeg', [
      '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30',
      '-t', '2.0', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4Path
    ], { encoding: 'utf8' });
    assert(ff.status === 0, `ffmpeg gagal membuat klip uji: ${ff.stderr}`);

    const htmlPath = path.join(tmpDir, 'clip-test.html');
    const tokensUrl = pathToFileURL(path.join(STYLE_DIR, 'tokens.css')).href;
    const layoutsUrl = pathToFileURL(path.join(STYLE_DIR, 'layouts.css')).href;
    const brandUrl = pathToFileURL(path.join(ROOT, 'studio', 'brand', 'brand.js')).href;
    const kitUrl = pathToFileURL(path.join(ROOT, 'studio', 'engine', 'motion-kit.js')).href;
    const gsapUrl = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';

    const testHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<link rel="stylesheet" href="${tokensUrl}">
<link rel="stylesheet" href="${layoutsUrl}">
</head><body><svg id="filters"><defs></defs></svg>
<div id="stage" style="width:1920px;height:1080px"><div id="shakeWrap"><div id="world"><div class="paper"></div>
<div class="ly ly-clip-letterbox" id="s1" style="left:0;top:0"><div class="ly-pad"><div class="clip-lb-wrap">
  <div class="clip-hud"><div class="name in-flow" id="loc">UJI VIDEO</div><div class="clip-tc" id="tc">TC 00:00:00</div></div>
  <div class="cut is-video in-flow clip-monitor" id="mon"><video id="vid" src="${pathToFileURL(mp4Path).href}"></video></div>
  <div class="line in-flow" id="ln">Klip H264 <span class="hl"><i></i>sinkron</span></div>
</div></div></div>
</div></div><div id="subWrap" class="mode-editorial"><div id="sub" class="sub-editorial"></div></div></div>
<script src="${gsapUrl}"></script><script src="${brandUrl}"></script><script src="${kitUrl}"></script>
<script>
  const kit = StudioKit.createStage({ W: 1920, H: 1080, dur: 3.0, subMode: 'editorial' });
  kit.label('#loc', 0); kit.label('#tc', 0); kit.fly('#mon', 0, { floatAmp: 0 }); kit.say('#ln', 0.1);
  kit.clip('#vid', { at: 0.5, in: 0, out: 2.0, rate: 1, hold: true, tcSel: '#tc', fps: 30 });
  kit.finalize();
</script></body></html>`;
    await writeFile(htmlPath, testHtml, 'utf8');

    const cdp = await launchCdp({ width: 1920, height: 1080, gpu: false });
    try {
      await cdp.navigate(pathToFileURL(htmlPath).href + '?clean=1');
      await cdp.waitOpenerReady();
      await cdp.evalJs(`(async()=>{ await window.OPENER.seekFrame(1.0); window.OPENER.seek(1.0); })()`, true);
      const r1 = JSON.parse(await cdp.evalJs(`JSON.stringify({ ready: window.OPENER.clipsReady(), w: document.getElementById('vid').videoWidth, ct: Number(document.getElementById('vid').currentTime.toFixed(3)), tc: document.getElementById('tc').textContent })`));
      assert(r1.ready && r1.w === 320, `Video uji tidak siap: ${JSON.stringify(r1)}`);
      assert(Math.abs(r1.ct - 0.5) < 0.05, `Seek video di t=1.0 salah: currentTime=${r1.ct}`);
      assert(r1.tc === 'TC 00:00:15', `Timecode di t=1.0 salah: ${r1.tc}`);

      await cdp.evalJs(`(async()=>{ await window.OPENER.seekFrame(1.7); window.OPENER.seek(1.7); })()`, true);
      const r2 = JSON.parse(await cdp.evalJs(`JSON.stringify({ ct: Number(document.getElementById('vid').currentTime.toFixed(3)), tc: document.getElementById('tc').textContent })`));
      assert(Math.abs(r2.ct - 1.2) < 0.05, `Seek video di t=1.7 salah: currentTime=${r2.ct}`);
      assert(r2.tc === 'TC 00:01:06', `Timecode di t=1.7 salah: ${r2.tc}`);
      console.log(`VIDEO_CLIP_OK: seekFrame H.264 320x180 & timecode deterministik lulus (${r1.tc}, ${r2.tc})`);
    } finally {
      await cdp.close();
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

await checkStaticHygiene();
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-16x9.html'), 1920, 1080);
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-9x16.html'), 1080, 1920);
await testRealVideoClipIntegration();
console.log('ALL_VERIFY_LAYOUTS_PASSED');

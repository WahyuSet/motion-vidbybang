/* =========================================================================
   Verifikasi Presisi 19 Layout Jejakala (verify-layouts.mjs)
   Menguji:
   1. Anti-PPT & kebersihan kode (0 <section>, 0 .scene, 0 em dash, 0 random/Date.now)
   2. Kelengkapan 19 layout di catalog-16x9.html & catalog-9x16.html
   3. Font >= 30px (HTML & SVG), bebas Safe Zone, bebas Watermark, bebas tabrakan Subtitle
   4. Determinisme timeline saat scrub acak (maju-mundur)
   5. Integrasi real H.264 <video> + kit.clip({ tcSel }) + seekFrame()
   6. Primitif gerak 2.5D baru (muteSub, spliceFlash, parallax, cam.whip)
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
  'line-chart',
  'cutout-hero',
  'chapter-poster',
  'collage-spread',
  'recap-web'
];

const EXPECTED_SHORT_FULL_LAYOUTS = [
  'dossier-split',
  'split-vs',
  'doc-redact',
  'timeline-track',
  'map-tactical',
  'stat-compare',
  'scale-grid',
  'quote-profile',
  'clip-editorial-split',
  'clip-dual-compare',
  'line-chart',
  'cutout-hero'
];

const EXPECTED_V_LAYOUTS = [
  'v-fullbleed',
  'v-bignum',
  'v-stack',
  'v-word-slam',
  'v-map-zoom',
  'v-clip',
  'v-doc-scroll',
  'v-timeline-drop',
  'v-profile',
  'v-loop-close'
];

const EXPECTED_C_LAYOUTS = [
  'c-fullbleed',
  'c-bignum',
  'c-split',
  'c-word-slam',
  'c-map-zoom',
  'c-clip',
  'c-profile',
  'c-doc-scroll',
  'c-timeline-pan',
  'c-triptych'
];

// v-timeline-drop (s8) dicek di 29.4 dtk: setelah cam.home selesai, sebelum cam.look turun
const V_SNAP_TIMES = [1.8, 5.8, 9.8, 13.8, 17.8, 21.8, 25.8, 29.4, 33.8, 37.8];
// c-timeline-pan (s9) dicek di 33.4 dtk: setelah cam.home selesai, sebelum cam.look geser kanan
const C_SNAP_TIMES = [1.8, 5.8, 9.8, 13.8, 17.8, 21.8, 25.8, 29.8, 33.4, 37.8];

const CATALOG_PROBE = `JSON.stringify({
  worldTx: getComputedStyle(document.getElementById('world')).transform,
  s1PhotoOp: getComputedStyle(document.getElementById('s1-photo')).opacity,
  s4Red: getComputedStyle(document.querySelector('#s4-red1 i')).transform,
  s7Head: document.getElementById('s7-head').getAttribute('transform'),
  s8Bar: getComputedStyle(document.getElementById('s8-bar2')).transform,
  s15ClipW: document.getElementById('s15-clip').getAttribute('width'),
  s15PeakOp: getComputedStyle(document.getElementById('s15-peak')).opacity,
  s16LeftTx: getComputedStyle(document.getElementById('s16-txt-l')).transform,
  s16CutTr: document.getElementById('s16-cutout').style.translate,
  s19W1Off: document.getElementById('s19-w1').style.strokeDashoffset
})`;

const V_CATALOG_PROBE = `JSON.stringify({
  worldTx: getComputedStyle(document.getElementById('world')).transform,
  s1Media: getComputedStyle(document.getElementById('s1-media')).transform,
  s2Num: document.getElementById('s2-num').textContent,
  s3PaneB: getComputedStyle(document.getElementById('s3-pane-b')).clipPath,
  s4SlamOp: getComputedStyle(document.getElementById('s4-slam')).opacity,
  s5Route: document.getElementById('s5-route').style.strokeDashoffset,
  s6Tc: document.getElementById('s6-tc').textContent,
  s7Sheet: getComputedStyle(document.getElementById('s7-sheet')).transform,
  s8FillB: getComputedStyle(document.getElementById('s8-fill-b')).transform,
  s10Media: getComputedStyle(document.getElementById('s10-media')).transform
})`;

const C_CATALOG_PROBE = `JSON.stringify({
  worldTx: getComputedStyle(document.getElementById('world')).transform,
  s1Media: getComputedStyle(document.getElementById('s1-media')).transform,
  s2Num: document.querySelector('#s2 .c-num').textContent,
  s4SlamOp: getComputedStyle(document.querySelector('#s4 .c-slam')).opacity,
  s5Route: document.getElementById('s5-route').style.strokeDashoffset,
  s6Tc: document.getElementById('s6-tc').textContent,
  s7NameOp: getComputedStyle(document.getElementById('s7-name')).opacity,
  s8Sheet: getComputedStyle(document.getElementById('s8-sheet')).transform,
  s9FillB: getComputedStyle(document.getElementById('s9-fill-b')).transform,
  s10Pane2: getComputedStyle(document.getElementById('s10-p2')).clipPath
})`;

const SNAP_TIMES = [2.2, 5.2, 8.2, 11.2, 14.2, 17.2, 20.2, 23.2, 26.2, 29.2, 32.2, 35.2, 38.2, 41.2, 44.2, 47.2, 50.2, 53.2, 56.2];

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
    path.join(STYLE_DIR, 'layouts-v.css'),
    path.join(STYLE_DIR, 'catalog-9x16-v.html'),
    path.join(STYLE_DIR, 'catalog-v-timeline.js'),
    path.join(STYLE_DIR, 'layouts-c.css'),
    path.join(STYLE_DIR, 'catalog-16x9-c.html'),
    path.join(STYLE_DIR, 'catalog-c-timeline.js'),
    path.join(ROOT, 'studio', 'engine', 'svg-kit.js'),
    path.join(ROOT, 'studio', 'engine', 'motion-kit.js')
  ];
  const strictEmDashFiles = new Set(['layouts.css', 'catalog-timeline.js', 'catalog-16x9.html', 'catalog-9x16.html', 'starter-16x9.html', 'starter-9x16.html', 'svg-kit.js', 'layouts-v.css', 'catalog-9x16-v.html', 'catalog-v-timeline.js', 'layouts-c.css', 'catalog-16x9-c.html', 'catalog-c-timeline.js']);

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
    if (cat === 'catalog-9x16.html') {
      for (const id of EXPECTED_SHORT_FULL_LAYOUTS) {
        assert(html.includes(`ly-${id} is-full`), `${cat} belum memakai mode full-bleed pada ly-${id}`);
      }
    }
  }
  const starter9 = await readFile(path.join(STYLE_DIR, 'starter-9x16.html'), 'utf8');
  assert(starter9.includes('layouts-v.css') && starter9.includes('ly-v-'), 'starter-9x16.html belum memakai layout native v-* (layouts-v.css)');
  const starter16 = await readFile(path.join(STYLE_DIR, 'starter-16x9.html'), 'utf8');
  assert(starter16.includes('layouts-c.css') && starter16.includes('ly-c-'), 'starter-16x9.html belum memakai layout full-bleed c-* (layouts-c.css)');
  assert(!/\b1325\b/.test(starter16), 'starter-16x9.html masih memuat sisa demo lama (1325)');
  const vHtml = await readFile(path.join(STYLE_DIR, 'catalog-9x16-v.html'), 'utf8');
  for (const id of EXPECTED_V_LAYOUTS) {
    assert(vHtml.includes(`ly-${id}`), `catalog-9x16-v.html kehilangan layout ly-${id}`);
  }
  const cHtml = await readFile(path.join(STYLE_DIR, 'catalog-16x9-c.html'), 'utf8');
  for (const id of EXPECTED_C_LAYOUTS) {
    assert(cHtml.includes(`ly-${id}`), `catalog-16x9-c.html kehilangan layout ly-${id}`);
  }
  console.log(`STATIC_HYGIENE_OK: ${files.length} berkas bersih, 19 layout lengkap di 16x9 & 9x16 (12 layout .is-full + 3 bleed bawaan di Short), ${EXPECTED_V_LAYOUTS.length} layout v-* lengkap, starter memakai v-*, ${EXPECTED_C_LAYOUTS.length} layout c-* lengkap`);
}

async function auditCatalogRuntime(htmlFile, expectW, expectH, {
  snapTimes = SNAP_TIMES,
  probeExpr = CATALOG_PROBE,
  probeTimes = [56.2, 47.2, 44.2, 20.2, 11.2, 23.2, 2.2],
  label = '19/19 layout + peta baseplate + SVG Pro + 2.5D'
} = {}) {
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

    for (let i = 0; i < snapTimes.length; i++) {
      const t = snapTimes[i];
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
        if (sub && sub.classList.contains('sub-editorial') && getComputedStyle(sub).fontSize !== '44px') issues.push('Subtitle editorial Long harus 44px, dapat ' + getComputedStyle(sub).fontSize);

        const stageW = ${expectW};
        const stageH = ${expectH};
        const items = [...slot.querySelectorAll('*'), ...document.querySelectorAll('#hud *')];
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
            el.classList.contains('reticle') || el.classList.contains('lc-box') ||
            el.classList.contains('ch-cutout') || el.classList.contains('ch-badge') ||
            el.classList.contains('cp-sub') || el.classList.contains('cs-quote') ||
            el.classList.contains('rw-node') || el.classList.contains('rw-anchor') ||
            el.classList.contains('v-key') || el.classList.contains('v-num') ||
            el.classList.contains('v-num-label') || el.classList.contains('v-credit') ||
            el.classList.contains('v-tag') ||
            el.classList.contains('v-label') || el.classList.contains('v-slam') ||
            el.classList.contains('c-key') || el.classList.contains('c-num') ||
            el.classList.contains('c-num-label') || el.classList.contains('c-credit') ||
            el.classList.contains('c-tag') || el.classList.contains('c-label') ||
            el.classList.contains('c-slam') || el.classList.contains('v-q') ||
            el.classList.contains('v-clip-tc') || el.classList.contains('v-clip-loc') ||
            el.classList.contains('v-clip-rec') || el.classList.contains('v-tl-node') ||
            el.classList.contains('v-quote') || el.classList.contains('v-name') ||
            el.classList.contains('v-meta') || el.classList.contains('c-clip-rec') ||
            el.classList.contains('c-clip-tc') || el.classList.contains('c-quote') ||
            el.classList.contains('c-profile-name') || el.classList.contains('c-profile-meta') ||
            el.classList.contains('c-doc-heading') || el.classList.contains('c-doc-ref') ||
            el.classList.contains('c-tl-year') || el.classList.contains('c-tl-note') ||
            el.classList.contains('c-tri-sub') || el.classList.contains('c-tri-label');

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

        // Cek zero overlap antar node di evidence-board & timeline-track & split-vs & recap-web
        const groups = ['.board-node, .board-rel, .board-headline', '.tl-card', '.vs-pane', '.rw-node, .rw-anchor'];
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

      if (probeTimes.includes(t)) {
        forwardSnapshots[t] = await cdp.evalJs(probeExpr);
      }
    }

    // Uji scrub deterministik acak: lompat ke 56.2 -> 0.5 -> cek kembali 11.2, 20.2, 23.2, 44.2, 47.2, 56.2
    await cdp.evalJs(`window.OPENER.seek(${Math.max(...probeTimes)}); window.OPENER.seek(0.5);`);
    for (const t of probeTimes) {
      await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); })()`, true);
      const back = await cdp.evalJs(probeExpr);
      assert(back === forwardSnapshots[t], `${path.basename(htmlFile)} non-deterministik saat scrub mundur ke ${t}s:\n  fwd=${forwardSnapshots[t]}\n  bak=${back}`);
    }

    assert(cdp.errors.length === 0, `${path.basename(htmlFile)} console errors: ${JSON.stringify(cdp.errors)}`);
    console.log(`CATALOG_OK (${path.basename(htmlFile)}, ${meta.W}x${meta.H}): ${label} lulus geometri, font>=30px, safezone, watermark, & scrub deterministik`);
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

async function testNewMotionPrimitives() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'jk-mot-test-'));
  try {
    const htmlPath = path.join(tmpDir, 'mot-test.html');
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
<div class="ly" id="s1" style="left:0;top:0"><div class="ly-pad"><div id="pxEl" style="width:200px;height:200px;background:#E2A83B"></div></div></div>
<div class="ly" id="s2" style="left:2640px;top:0"><div class="ly-pad"><div id="pxEl2" style="width:200px;height:200px;background:#D94632"></div></div></div>
</div></div><div id="subWrap" class="mode-editorial"><div id="sub" class="sub-editorial"></div></div></div>
<script src="${gsapUrl}"></script><script src="${brandUrl}"></script><script src="${kitUrl}"></script>
<script>
  const kit = StudioKit.createStage({
    W: 1920, H: 1080, dur: 5.0, subMode: 'editorial',
    subSuppress: [[1.5, 3.0]],
    voAlign: { segments: [{ a: 0.2, b: 4.8, t: 'Uji subtitle suppression deterministik.' }] }
  });
  const s1 = kit.slotOf('#s1'), s2 = kit.slotOf('#s2');
  kit.parallax('#pxEl', { dx: 0.2, dy: 0, anchor: s1 });
  kit.cam.whip(2.0, s2.x, s2.y, 1.0, 0.50, { blur: 18, axis: 'x' });
  kit.spliceFlash(2.0, { dur: 0.40, tone: 'crimson' });
  kit.finalize();
</script></body></html>`;
    await writeFile(htmlPath, testHtml, 'utf8');

    const cdp = await launchCdp({ width: 1920, height: 1080, gpu: false });
    try {
      await cdp.navigate(pathToFileURL(htmlPath).href + '?clean=1');
      await cdp.waitOpenerReady();

      const snap = async (t) => JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); return JSON.stringify({ subOp: parseFloat(getComputedStyle(document.getElementById('sub')).opacity), flOp: parseFloat(getComputedStyle(document.getElementById('spliceFlash')).opacity), flTone: document.getElementById('spliceFlash').dataset.tone || '', pxTr: document.getElementById('pxEl').style.translate, worldFilter: document.getElementById('world').style.filter }); })()`, true));

      const t08 = await snap(0.8);
      const t21 = await snap(2.1);
      const t38 = await snap(3.8);
      assert(t08.subOp >= 0.95, `Subtitle seharusnya tampil di 0.8s: ${JSON.stringify(t08)}`);
      assert(t08.flOp === 0, `SpliceFlash seharusnya mati di 0.8s: ${JSON.stringify(t08)}`);
      assert(t21.subOp === 0, `Subtitle seharusnya tersembunyi (subSuppress) di 2.1s: ${JSON.stringify(t21)}`);
      assert(t21.flOp > 0.3 && t21.flTone === 'crimson', `SpliceFlash seharusnya aktif (crimson) di 2.1s: ${JSON.stringify(t21)}`);
      assert(t38.subOp >= 0.95 && t38.flOp === 0, `Di 3.8s subtitle harus kembali aktif & flash mati: ${JSON.stringify(t38)}`);
      assert(t38.pxTr !== '0.00px 0.00px' && t38.pxTr.includes('px'), `Parallax tidak bergeser saat kamera pindah: ${JSON.stringify(t38)}`);
      assert(t38.worldFilter === 'none' || t38.worldFilter === '', `Whip blur tidak bersih setelah selesai: ${JSON.stringify(t38)}`);

      // Scrub mundur ke 0.8s & 2.1s untuk memastikan determinisme penuh
      const back08 = await snap(0.8);
      const back21 = await snap(2.1);
      assert(JSON.stringify(back08) === JSON.stringify(t08), `Non-deterministik saat scrub mundur ke 0.8s: fwd=${JSON.stringify(t08)} bak=${JSON.stringify(back08)}`);
      assert(JSON.stringify(back21) === JSON.stringify(t21), `Non-deterministik saat scrub mundur ke 2.1s: fwd=${JSON.stringify(t21)} bak=${JSON.stringify(back21)}`);
      console.log('MOTION_PRIMITIVES_OK: subSuppress, spliceFlash, parallax, & cam.whip deterministik lulus');
    } finally {
      await cdp.close();
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

async function testShortPrimitives() {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'jk-short-test-'));
  try {
    const htmlPath = path.join(tmpDir, 'short-test.html');
    const tokensUrl = pathToFileURL(path.join(STYLE_DIR, 'tokens.css')).href;
    const layoutsUrl = pathToFileURL(path.join(STYLE_DIR, 'layouts.css')).href;
    const brandUrl = pathToFileURL(path.join(ROOT, 'studio', 'brand', 'brand.js')).href;
    const kitUrl = pathToFileURL(path.join(ROOT, 'studio', 'engine', 'motion-kit.js')).href;
    const gsapUrl = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';

    const testHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<link rel="stylesheet" href="${tokensUrl}">
<link rel="stylesheet" href="${layoutsUrl}">
</head><body><svg id="filters"><defs></defs></svg>
<div id="stage" style="width:1080px;height:1920px"><div id="shakeWrap"><div id="world"><div class="paper"></div>
<div class="ly" id="s1" style="left:0;top:0"><div class="ly-pad">
<div id="kb" style="width:300px;height:300px;background:#E2A83B"></div>
<div id="mw" style="width:300px;height:200px;background:#D94632"></div>
<div id="ws" style="font-size:120px">SLAM</div>
<div id="la1" style="font-size:40px;opacity:0">A</div><div id="la2" style="font-size:40px;opacity:0">B</div>
</div></div>
</div></div><div id="subWrap" class="mode-kinetic"><div id="sub" class="sub-kinetic"></div></div></div>
<script src="${gsapUrl}"></script><script src="${brandUrl}"></script><script src="${kitUrl}"></script>
<script>
  const kit = StudioKit.createStage({
    W: 1080, H: 1920, dur: 6.0, subMode: 'kinetic', safeBottom: 400,
    voAlign: { segments: [{ a: 0.2, b: 5.8, t: 'Uji primitif Short deterministik.' }] }
  });
  kit.kenBurns('#kb', 0, 4, { to: { scale: 1.2, x: 0, y: -40 } });
  kit.cam.punch(1.0, 540, 700, 2.0);
  kit.cam.cut(2.0, 540, 960, 1.0);
  kit.maskWipe('#mw', 2.5, { dir: 'up' });
  kit.wordSlam('#ws', 3.5);
  kit.label(['#la1', '#la2'], 4.6);
  kit.unlabel(['#la1', '#la2'], 5.3);
  kit.finalize();
</script></body></html>`;
    await writeFile(htmlPath, testHtml, 'utf8');

    const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
    try {
      await cdp.navigate(pathToFileURL(htmlPath).href + '?clean=1');
      await cdp.waitOpenerReady();
      const snap = async (t) => JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); const g = id => document.getElementById(id); return JSON.stringify({ kbT: g('kb').style.transform, worldT: g('world').style.transform, mwClip: getComputedStyle(g('mw')).clipPath, wsOp: parseFloat(getComputedStyle(g('ws')).opacity), wsT: g('ws').style.transform, la1: parseFloat(getComputedStyle(g('la1')).opacity), la2: parseFloat(getComputedStyle(g('la2')).opacity) }); })()`, true));
      const scaleOf = s => { const m = /scale\(([\d.]+)\)/.exec(s || ''); return m ? Number(m[1]) : NaN; };

      const a05 = await snap(0.5);
      const a30 = await snap(3.0);
      assert(a05.kbT && a05.kbT !== a30.kbT, `kenBurns tidak bergerak: 0.5=${a05.kbT} 3.0=${a30.kbT}`);
      const a13 = await snap(1.3);
      assert(scaleOf(a13.worldT) > 1.9, `cam.punch belum mencapai z=2 di 1.3s: ${a13.worldT}`);
      const a195 = await snap(1.95);
      const a205 = await snap(2.05);
      assert(scaleOf(a195.worldT) > 1.9, `Sebelum cam.cut skala harus tetap 2: ${a195.worldT}`);
      assert(scaleOf(a205.worldT) === 1, `cam.cut harus instan ke z=1 di 2.05s: ${a205.worldT}`);
      const a24 = await snap(2.4);
      const a32 = await snap(3.2);
      assert(a24.mwClip === 'inset(100% 0px 0px)', `maskWipe awal salah di 2.4s: ${a24.mwClip}`);
      assert(a32.mwClip === 'inset(0px)', `maskWipe akhir salah di 3.2s: ${a32.mwClip}`);
      const a34 = await snap(3.4);
      const a42 = await snap(4.2);
      assert(a34.wsOp === 0, `wordSlam harus tersembunyi di 3.4s: ${a34.wsOp}`);
      assert(a42.wsOp >= 0.99, `wordSlam harus tampil di 4.2s: ${a42.wsOp}`);
      const a51 = await snap(5.1);
      const a58 = await snap(5.8);
      assert(a51.la1 >= 0.99 && a51.la2 >= 0.99, `label(array) harus menampilkan semua elemen di 5.1s: la1=${a51.la1} la2=${a51.la2}`);
      assert(a58.la1 === 0 && a58.la2 === 0, `unlabel(array) harus menyembunyikan semua elemen di 5.8s: la1=${a58.la1} la2=${a58.la2}`);

      const b13 = await snap(1.3);
      const b24 = await snap(2.4);
      assert(JSON.stringify(b13) === JSON.stringify(a13), `Non-deterministik di 1.3s: fwd=${JSON.stringify(a13)} bak=${JSON.stringify(b13)}`);
      assert(JSON.stringify(b24) === JSON.stringify(a24), `Non-deterministik di 2.4s: fwd=${JSON.stringify(a24)} bak=${JSON.stringify(b24)}`);
      console.log('SHORT_PRIMITIVES_OK: kenBurns, cam.punch, cam.cut, maskWipe, wordSlam deterministik lulus');
    } finally {
      await cdp.close();
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

const OVERLAY_TEXT = '.v-credit, .v-key, .v-tag, .v-num, .v-num-label, .v-slam, .v-q, .v-clip-loc, .v-clip-rec, .v-clip-tc, .v-tl-node, .v-quote, .v-name, .v-meta, .c-credit, .c-key, .c-tag, .c-num, .c-num-label, .c-slam, .c-clip-rec, .c-clip-tc, .c-quote, .c-profile-name, .c-profile-meta, .c-doc-heading, .c-doc-ref, .c-tl-year, .c-tl-note, .c-tri-sub, .c-tri-label, .reticle-tag';
const HUD_TEXT = '#hud .v-credit, #hud .v-key, #hud .v-tag, #hud .c-credit, #hud .c-key, #hud .c-tag, #hud .c-num, #hud .c-num-label, #hud .c-slam';
const WORLD_TEXT = '#world .reticle-tag, #world .stamp, #world .v-label, #world .credit, #world .v-credit, #world .v-key, #world .v-tag, #world .c-label, #world .c-credit, #world .c-key, #world .c-tag, #world .c-num, #world .c-num-label, #world .c-slam';

async function testPostPunchOverlays(htmlFile, times, { mustShow = {}, subscrimAt = null } = {}) {
  const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1&safezone=1');
    await cdp.waitOpenerReady();
    const { W, H } = JSON.parse(await cdp.evalJs(`JSON.stringify({ W: window.OPENER.W, H: window.OPENER.H })`));
    await cdp.setViewport(W, H);
    for (const t of times) {
      const issues = JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const sub = document.getElementById('sub');
        const subR = sub.getBoundingClientRect();
        const subOp = parseFloat(getComputedStyle(sub).opacity);
        const szR = document.querySelector('.safezone-bottom').getBoundingClientRect();
        const out = [];
        for (const el of document.querySelectorAll('${OVERLAY_TEXT}')) {
          let op = 1;
          for (let n = el; n && n !== document.body; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity);
          if (op < 0.05) continue;
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > ${H} || r.right < 0 || r.left > ${W}) continue;
          if (r.left < -2 || r.right > ${W} + 2 || r.top < -2) out.push((el.id || el.className) + ' terpotong tepi layar (' + Math.round(r.left) + '..' + Math.round(r.right) + ')');
          if (r.bottom > szR.top - 1) out.push((el.id || el.className) + ' masuk safezone (bottom=' + Math.round(r.bottom) + ')');
          if (subOp > 0.1 && hits(r, subR)) out.push((el.id || el.className) + ' menabrak subtitle (' + Math.round(r.top) + '..' + Math.round(r.bottom) + ' vs ' + Math.round(subR.top) + '..' + Math.round(subR.bottom) + ')');
        }
        const visible = el => { let op = 1; for (let n = el; n && n !== document.body; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity); const r = el.getBoundingClientRect(); return op >= 0.05 && r.width > 0 && r.bottom > 0 && r.top < ${H} && r.right > 0 && r.left < ${W}; };
        const hudEls = [...document.querySelectorAll('${HUD_TEXT}')].filter(visible);
        const worldEls = [...document.querySelectorAll('${WORLD_TEXT}')].filter(visible);
        for (const h of hudEls) for (const w of worldEls) {
          if (hits(h.getBoundingClientRect(), w.getBoundingClientRect())) out.push('teks HUD ' + h.id + ' menabrak teks dunia ' + (w.id || w.className));
        }
        return JSON.stringify(out); })()`, true));
      assert(issues.length === 0, `${path.basename(htmlFile)} @ ${t}s setelah punch/cut:\n  - ${issues.join('\n  - ')}`);
      for (const id of mustShow[t] || []) {
        const st = JSON.parse(await cdp.evalJs(`(() => { const el = document.getElementById('${id}'); let op = 1; for (let n = el; n && n !== document.body; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity); return JSON.stringify({ op, inHud: !!el.closest('#hud') }); })()`));
        assert(st.inHud && st.op > 0.9, `${path.basename(htmlFile)} @ ${t}s: #${id} harus tetap tampil di lapisan #hud saat punch (op=${st.op}, inHud=${st.inHud})`);
      }
    }
    if (subscrimAt) {
      const bg = await cdp.evalJs(`getComputedStyle(document.querySelector('${subscrimAt}'), '::after').backgroundImage`);
      assert(/gradient/.test(bg), `${path.basename(htmlFile)}: ${subscrimAt} di permukaan kertas butuh gradasi gelap di belakang subtitle (::after), dapat: ${bg}`);
    }
    console.log(`POST_PUNCH_OK (${path.basename(htmlFile)}): teks overlay bebas subtitle & safezone di ${times.join(', ')}s`);
  } finally {
    await cdp.close();
  }
}

/* Teks #hud tidak ikut kamera: kalau tidak disembunyikan, ia menempel di adegan berikutnya. */
async function testHudReleased(htmlFile, t, ids) {
  const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
    await cdp.waitOpenerReady();
    const ops = JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return JSON.stringify(${JSON.stringify(ids)}.map(id => { const el = document.getElementById(id); let op = 1; for (let n = el; n && n !== document.body; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity); return [id, op]; })); })()`, true));
    const stuck = ops.filter(([, op]) => op > 0.05);
    assert(stuck.length === 0, `${path.basename(htmlFile)} @ ${t}s: teks #hud adegan lama masih tampil: ${JSON.stringify(stuck)}`);
    console.log(`HUD_RELEASED_OK (${path.basename(htmlFile)}): ${ids.length} teks HUD sudah keluar di ${t}s`);
  } finally {
    await cdp.close();
  }
}

/* Frame 0 halaman baru harus sama dengan frame 0 setelah scrub (render.mjs merender frame 0 dari halaman baru). */
async function testFreshFrameZero(htmlFile) {
  const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
    await cdp.waitOpenerReady();
    const at = async t => cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); return document.getElementById('world').style.transform; })()`, true);
    const fresh = await at(0);
    await at(0.5);
    const back = await at(0);
    assert(fresh === back, `${path.basename(htmlFile)}: frame 0 halaman baru (${fresh}) != frame 0 setelah scrub (${back})`);
    console.log(`FRESH_FRAME0_OK (${path.basename(htmlFile)}): ${fresh}`);
  } finally {
    await cdp.close();
  }
}

/* v-loop-close: frame akhir harus sama dengan frame 0 (kamera relatif slot, transform media, teks keluar). */
async function testLoopClose(htmlFile, { hook, close }) {
  const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
    await cdp.waitOpenerReady();
    const state = async (t, slot) => JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const slot = document.getElementById('${slot}');
      const r = slot.getBoundingClientRect();
      const media = slot.querySelector('.v-media');
      const texts = [...slot.querySelectorAll('.v-key, .v-tag, .v-q, .v-credit')].map(el => { let op = 1; for (let n = el; n && n !== document.body; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity); return op; });
      return JSON.stringify({ left: r.left, top: r.top, w: r.width, media: new DOMMatrix(getComputedStyle(media).transform).toString(), maxTextOp: Math.max(0, ...texts) }); })()`, true));
    const dur = JSON.parse(await cdp.evalJs('JSON.stringify(window.OPENER.DURATION)'));
    // Frame 0 diukur dari halaman baru, sama seperti render.mjs merender frame pertama
    const a = await state(0, hook);
    const b = await state(dur - 1 / 60, close);
    const near = (x, y) => Math.abs(x - y) <= 2;
    assert(near(a.left, b.left) && near(a.top, b.top) && near(a.w, b.w), `${path.basename(htmlFile)}: framing kamera akhir ${JSON.stringify(b)} != frame 0 ${JSON.stringify(a)}`);
    const ma = new Float64Array(a.media.match(/-?[\d.e-]+/g).map(Number));
    const mb = new Float64Array(b.media.match(/-?[\d.e-]+/g).map(Number));
    assert(ma.every((v, i) => Math.abs(v - mb[i]) < (i < 4 ? 0.005 : 1)), `${path.basename(htmlFile)}: transform media akhir ${b.media} != frame 0 ${a.media}`);
    assert(a.maxTextOp < 0.05 && b.maxTextOp < 0.05, `${path.basename(htmlFile)}: teks harus keluar di frame 0 dan frame akhir (awal=${a.maxTextOp}, akhir=${b.maxTextOp})`);
    console.log(`LOOP_CLOSE_OK (${path.basename(htmlFile)}): frame akhir #${close} sama dengan frame 0 #${hook}`);
  } finally {
    await cdp.close();
  }
}

/* Memastikan 100% layout v-* benar-benar full-bleed edge-to-edge 1080x1920 tanpa bingkai kosong. */
async function testFullBleedCoverage(htmlFile, times) {
  const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
  try {
    await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
    await cdp.waitOpenerReady();
    const { W, H } = JSON.parse(await cdp.evalJs(`JSON.stringify({ W: window.OPENER.W, H: window.OPENER.H })`));
    await cdp.setViewport(W, H);
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      const slotId = `s${i + 1}`;
      const ok = JSON.parse(await cdp.evalJs(`(async()=>{ window.OPENER.seek(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const slot = document.getElementById('${slotId}');
        const panes = [...slot.querySelectorAll('.v-pane')];
        if (panes.length >= 2) {
          const rs = panes.map(p => p.getBoundingClientRect());
          const minL = Math.min(...rs.map(r => r.left)), maxR = Math.max(...rs.map(r => r.right));
          const minT = Math.min(...rs.map(r => r.top)), maxB = Math.max(...rs.map(r => r.bottom));
          return JSON.stringify({ full: minL <= 2 && maxR >= ${W} - 2 && minT <= 2 && maxB >= ${H} - 2, box: [minL, minT, maxR, maxB].map(Math.round) });
        }
        const media = slot.querySelector('.bleed-wrap > .v-media, .bleed-wrap > .v-doc-window');
        if (!media) return JSON.stringify({ full: false, box: null });
        const r = media.getBoundingClientRect();
        return JSON.stringify({ full: r.left <= 2 && r.right >= ${W} - 2 && r.top <= 2 && r.bottom >= ${H} - 2, box: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      })()`, true));
      assert(ok.full, `${path.basename(htmlFile)} @ ${t}s (${slotId}) belum full-bleed 1080x1920: ${JSON.stringify(ok.box)}`);
    }
    console.log(`FULLBLEED_OK (${path.basename(htmlFile)}): ${times.length}/${times.length} layout mengisi penuh 1080x1920`);
  } finally {
    await cdp.close();
  }
}

await checkStaticHygiene();
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-16x9.html'), 1920, 1080);
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-9x16.html'), 1080, 1920);
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-9x16-v.html'), 1080, 1920, {
  snapTimes: V_SNAP_TIMES,
  probeExpr: V_CATALOG_PROBE,
  probeTimes: [37.8, 17.8, 9.8, 1.8, 13.8, 21.8, 25.8, 29.4, 33.8],
  label: '10/10 layout v-* 9:16-native'
});
{
  const r = spawnSync(process.execPath, [path.join(ROOT, 'studio', 'engine', 'tempo-check.mjs'), path.join(STYLE_DIR, 'catalog-9x16-v.html')], { encoding: 'utf8' });
  assert(r.status === 0, `catalog-9x16-v.html gagal tempo-check:\n${r.stdout}${r.stderr}`);
  console.log(`V_TEMPO_OK: ${r.stdout.trim()}`);
}
await auditCatalogRuntime(path.join(STYLE_DIR, 'catalog-16x9-c.html'), 1920, 1080, {
  snapTimes: C_SNAP_TIMES,
  probeExpr: C_CATALOG_PROBE,
  probeTimes: [37.8, 17.8, 9.8, 1.8, 13.8, 21.8, 25.8, 29.8, 33.4],
  label: '10/10 layout c-* 16:9 full-bleed'
});
{
  const r = spawnSync(process.execPath, [path.join(ROOT, 'studio', 'engine', 'tempo-check.mjs'), path.join(STYLE_DIR, 'catalog-16x9-c.html'), '--long'], { encoding: 'utf8' });
  assert(r.status === 0, `catalog-16x9-c.html gagal tempo-check --long:\n${r.stdout}${r.stderr}`);
  console.log(`C_TEMPO_OK: ${r.stdout.trim()}`);
}
await testRealVideoClipIntegration();
await testNewMotionPrimitives();
await testShortPrimitives();
await testPostPunchOverlays(path.join(STYLE_DIR, 'starter-9x16.html'), [2.6, 3.6, 7.0, 10.6], { mustShow: { 2.6: ['s1-key'] } });
await testPostPunchOverlays(path.join(STYLE_DIR, 'catalog-9x16-v.html'), [2.8, 7.0, 11.0, 14.6, 18.6, 22.8, 27.0, 31.2, 34.8, 38.4], { mustShow: { 18.6: ['s5-key'] }, subscrimAt: '#s7' });
await testHudReleased(path.join(STYLE_DIR, 'catalog-9x16-v.html'), 21.8, ['s5-key']);
await testFullBleedCoverage(path.join(STYLE_DIR, 'catalog-9x16-v.html'), V_SNAP_TIMES);
await testFreshFrameZero(path.join(STYLE_DIR, 'catalog-9x16-v.html'));
await testFreshFrameZero(path.join(STYLE_DIR, 'catalog-16x9-c.html'));
await testLoopClose(path.join(STYLE_DIR, 'catalog-9x16-v.html'), { hook: 's1', close: 's10' });
await testPostPunchOverlays(path.join(STYLE_DIR, 'starter-16x9.html'), [2.6, 3.8, 8.0, 13.6], { mustShow: { 2.6: ['s1-key', 's1-tag'] } });
{
  const r = spawnSync(process.execPath, [path.join(ROOT, 'studio', 'engine', 'tempo-check.mjs'), path.join(STYLE_DIR, 'starter-16x9.html'), '--long'], { encoding: 'utf8' });
  assert(r.status === 0, `starter-16x9.html gagal tempo-check --long:\n${r.stdout}${r.stderr}`);
  console.log(`STARTER16_TEMPO_OK: ${r.stdout.trim()}`);
}
await testPostPunchOverlays(path.join(STYLE_DIR, 'catalog-16x9-c.html'), [2.8, 7.0, 11.0, 14.6, 18.6, 22.8, 27.0, 31.2, 35.2, 39.0], { mustShow: { 18.6: ['s5-key', 's5-tag'] }, subscrimAt: '#s4' });
await testHudReleased(path.join(STYLE_DIR, 'catalog-16x9-c.html'), 21.8, ['s5-key', 's5-tag', 's5-src']);
console.log('ALL_VERIFY_LAYOUTS_PASSED');

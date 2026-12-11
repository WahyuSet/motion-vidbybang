/* =========================================================================
   Timeline Showcase Bersama untuk catalog-16x9.html & catalog-9x16.html
   Menguji seluruh 19 layout (01..15 + V1..V4) + SVG Pro + 2.5D Motion (57.0 detik).
   ========================================================================= */
(function (global) {
  'use strict';

  const VO_CATALOG = {
    segments: [
      { a: 0.30, b: 2.75, t: '01 Dossier Split foto arsip dan bukti utama.' },
      { a: 3.30, b: 5.75, t: '02 Hero Bleed gambar penuh dengan bidik fokus.' },
      { a: 6.30, b: 8.75, t: '03 Split VS membelah mitos dan fakta arsip.' },
      { a: 9.30, b: 11.75, t: '04 Doc Redact dokumen membuka sensor jadi sorotan.' },
      { a: 12.30, b: 14.75, t: '05 Evidence Board simpul bukti terhubung benang merah.' },
      { a: 15.30, b: 17.75, t: '06 Timeline Track rel kronologi berjalan tiga era.' },
      { a: 18.30, b: 20.75, t: '07 Map Tactical peta sejarah serta rute rempah.' },
      { a: 21.30, b: 23.75, t: '08 Stat Compare skala data lewat batang tumbuh.' },
      { a: 24.30, b: 26.75, t: '09 Scale Grid kisi unit untuk rasio nyata.' },
      { a: 27.30, b: 29.75, t: '10 Quote Profile potret tokoh dengan kutipan asli.' },
      { a: 30.30, b: 32.75, t: 'V1 Clip Letterbox monitor footage sinkron ke timeline.' },
      { a: 33.30, b: 35.75, t: 'V2 Clip Split klip bergerak dengan panel fakta.' },
      { a: 36.30, b: 38.75, t: 'V3 Clip Annotated footage penuh bersama callout aktif.' },
      { a: 39.30, b: 41.75, t: 'V4 Clip Dual Compare arsip dulu vs kini.' },
      { a: 42.30, b: 44.75, t: '11 Line Chart grafik kurva tren dan puncak.' },
      { a: 45.30, b: 47.75, t: '12 Cutout Hero teks terbelah di balik subjek.' },
      { a: 48.30, b: 50.75, t: '13 Chapter Poster pembuka bab crimson wash.' },
      { a: 51.30, b: 53.75, t: '14 Collage Spread kliping foto miring dan kutipan.' },
      { a: 54.30, b: 56.75, t: '15 Recap Web rangkuman simpul terikat jangkar.' }
    ]
  };

  function buildCatalogStage() {
    const stageEl = document.getElementById('stage');
    const isVert = parseInt(stageEl.style.height, 10) > parseInt(stageEl.style.width, 10);
    const W = isVert ? 1080 : 1920;
    const H = isVert ? 1920 : 1080;

    if (global.SvgKit) {
      global.SvgKit.mountIcons(document);
      const r2 = document.getElementById('s2-reticle-svg');
      if (r2) r2.innerHTML = global.SvgKit.reticleSvg({ idPulse: 's2-ret-pulse', variant: 'circle' });
      const r13 = document.getElementById('s13-reticle-svg');
      if (r13) r13.innerHTML = global.SvgKit.reticleSvg({ idPulse: 's13-ret-pulse', variant: 'box' });
      const cmp = document.getElementById('s7-compass');
      if (cmp) cmp.innerHTML = global.SvgKit.compassSvg({ size: 84 });

      const cGeom = isVert
        ? global.SvgKit.chartPath([22, 46, 38, 86, 62], { x0: 110, y0: 96, w: 760, h: 460, maxY: 100 })
        : global.SvgKit.chartPath([22, 46, 38, 86, 62], { x0: 140, y0: 66, w: 1460, h: 280, maxY: 100 });
      const curveEl = document.getElementById('s15-curve');
      const areaEl = document.getElementById('s15-area');
      if (curveEl && areaEl) {
        curveEl.setAttribute('d', cGeom.lineD);
        areaEl.setAttribute('d', cGeom.areaD);
      }
      const cutSvg = document.getElementById('s16-cutout-svg');
      if (cutSvg && global.SvgKit.cutoutPlaceholderSvg) {
        const s16Paper = document.getElementById('s16')?.classList.contains('ly-surface-paper');
        cutSvg.innerHTML = global.SvgKit.cutoutPlaceholderSvg({ tone: s16Paper ? 'light' : 'dark' });
      }
    }

    const kit = global.StudioKit.createStage({
      W,
      H,
      dur: 57.0,
      offsetSec: 0,
      safeBottom: isVert ? 400 : 110,
      voAlign: global.VO_ALIGN || VO_CATALOG,
      subMode: isVert ? 'kinetic' : 'editorial',
      maxWords: 4
    });

    const {
      tl, cam, slotOf, parallax, fly, bleed, say, drawPath, label,
      splitAround, clusterPop, spliceFlash,
      stampSlam, docHighlight, counter, mapRoute, chartReveal,
      barGrow, redactReveal, reticleLock, gridPop, clip
    } = kit;

    const slots = [];
    for (let i = 1; i <= 19; i++) slots.push(slotOf(`#s${i}`));
    const isFull = idx => Boolean(document.getElementById(`s${idx + 1}`)?.classList.contains('is-full'));

    function enterSlot(idx) {
      const t0 = idx * 3.0;
      const s = slots[idx];
      if (idx === 0) {
        tl.set(cam.state, { x: s.x - 110, y: s.y - 45, z: 1.22, onUpdate: cam.apply }, 0);
        cam.settle(0, s.x, s.y, 1.15, 0.65);
        cam.home(0.75, s.x, s.y, 0.70);
      } else {
        cam.into(t0, s.x - (isVert ? 0 : 130), s.y - 40, 1.24, 0.55);
        cam.settle(t0, s.x, s.y, 1.14, 0.65);
        cam.home(t0 + 0.70, s.x, s.y, 0.70);
      }
      return t0;
    }

    // 01. Dossier Split (0 - 3s)
    {
      const t = enterSlot(0);
      if (isFull(0)) {
        bleed('#s1-photo', t, { dur: 0.65, fromScale: 1.07 });
      } else {
        fly('#s1-photo', t + 0.05, { from: { x: -70, y: 0 }, dur: 0.55, floatAmp: 0 });
      }
      fly('#s1-card', t + 0.25, { from: { x: isFull(0) ? 0 : 70, y: isFull(0) ? 45 : 0 }, dur: 0.55, floatAmp: 0 });
      docHighlight('#s1-hl', t + 0.75, 0.35);
      fly('#s1-count', t + 0.45, { from: { x: 0, y: 40 }, dur: 0.50, floatAmp: 0 });
      counter('#s1-num', t + 0.55, { from: 1300, to: 1325, dur: 0.85, useGrouping: false });
      stampSlam('#s1-stamp', t + 1.05, { rot: -6, shakeAmp: 8 });
      label('#s1-src', t + 0.40);
      say('#s1-line', t + 0.60, { dur: 0.36, st: 0.045 });
    }

    // 02. Hero Bleed + Reticle Pro (3 - 6s)
    {
      const t = enterSlot(1);
      bleed('#s2-media', t - 0.15, { dur: 0.65, fromScale: 1.08 });
      reticleLock('#s2-reticle', t + 0.40, { pulseSel: '#s2-ret-pulse', start: t + 0.90, end: t + 2.95 });
      label('#s2-kicker', t + 0.35);
      say('#s2-line', t + 0.55, { dur: 0.36, st: 0.045 });
      label('#s2-src', t + 0.95);
    }

    // 03. Split VS (6 - 9s)
    {
      const t = enterSlot(2);
      if (isFull(2)) {
        bleed('#s3-left-media', t - 0.10, { dur: 0.55, fromScale: 1.06 });
        bleed('#s3-right-media', t + 0.10, { dur: 0.55, fromScale: 1.06 });
        tl.set(['#s3-left', '#s3-right'], { opacity: 1 }, t);
      } else {
        fly('#s3-left', t + 0.05, { from: { x: isVert ? 0 : -80, y: isVert ? -40 : 0 }, dur: 0.55, floatAmp: 0 });
        fly('#s3-right', t + 0.25, { from: { x: isVert ? 0 : 80, y: isVert ? 40 : 0 }, dur: 0.55, floatAmp: 0 });
        fly('#s3-left-media', t + 0.15, { from: { scale: 0.94 }, dur: 0.45, floatAmp: 0 });
        fly('#s3-right-media', t + 0.35, { from: { scale: 0.94 }, dur: 0.45, floatAmp: 0 });
      }
      label('#s3-tag-l', t + 0.20);
      label('#s3-tag-r', t + 0.40);
      say('#s3-line-l', t + 0.40, { dur: 0.32, st: 0.04 });
      say('#s3-line-r', t + 0.65, { dur: 0.32, st: 0.04 });
      stampSlam('#s3-vs', t + 0.85, { rot: 0, shakeAmp: 6 });
    }

    // 04. Doc Redact (9 - 12s)
    {
      const t = enterSlot(3);
      if (isFull(3)) bleed('#s4-bg', t - 0.10, { dur: 0.60, fromScale: 1.05 });
      fly('#s4-sheet', t + 0.05, { from: { y: 60, scale: 0.96 }, dur: 0.60, floatAmp: 0 });
      redactReveal('#s4-red1', t + 0.65, { dur: 0.42 });
      redactReveal('#s4-red2', t + 0.95, { dur: 0.42 });
      docHighlight('#s4-hl', t + 1.15, 0.38);
      stampSlam('#s4-stamp', t + 1.35, { rot: -6, shakeAmp: 8 });
    }

    // 05. Evidence Board Pro (drawPath sejati + panah + pushpin) (12 - 15s)
    {
      const t = enterSlot(4);
      fly('#s5-n1', t + 0.05, { from: { y: 40 }, dur: 0.45, floatAmp: 0 });
      fly('#s5-n1-img', t + 0.10, { from: { scale: 0.95 }, dur: 0.40, floatAmp: 0 });
      drawPath('#s5-w1', t + 0.35, { dur: 0.48 });
      label('#s5-r1', t + 0.55);
      fly('#s5-n2', t + 0.45, { from: { y: 40 }, dur: 0.45, floatAmp: 0 });
      fly('#s5-n2-img', t + 0.50, { from: { scale: 0.95 }, dur: 0.40, floatAmp: 0 });
      drawPath('#s5-w2', t + 0.75, { dur: 0.48 });
      label('#s5-r2', t + 0.95);
      fly('#s5-n3', t + 0.85, { from: { y: 40 }, dur: 0.45, floatAmp: 0 });
      fly('#s5-n3-img', t + 0.90, { from: { scale: 0.95 }, dur: 0.40, floatAmp: 0 });
      say('#s5-line', t + 1.05, { dur: 0.34, st: 0.04 });
    }

    // 06. Timeline Track (15 - 18s)
    {
      const t = enterSlot(5);
      if (isFull(5)) bleed('#s6-bg', t - 0.10, { dur: 0.60, fromScale: 1.05 });
      say('#s6-line', t + 0.10, { dur: 0.34, st: 0.04 });
      barGrow('#s6-prog', t + 0.25, { pct: 100, dur: 1.05, axis: isVert ? 'y' : 'x' });
      fly('#s6-c1', t + 0.35, { from: { y: 36 }, dur: 0.45, floatAmp: 0 });
      fly('#s6-c2', t + 0.65, { from: { y: 36 }, dur: 0.45, floatAmp: 0 });
      fly('#s6-c3', t + 0.95, { from: { y: 36 }, dur: 0.45, floatAmp: 0 });
    }

    // 07. Map Tactical Hybrid (Baseplate Peta Sejarah Nusantara + drawPath + panah) (18 - 21s)
    {
      const t = enterSlot(6);
      if (isFull(6)) bleed('#s7-bg', t - 0.15, { dur: 0.65, fromScale: 1.06 });
      tl.fromTo('#s7-map', { opacity: 0 }, { opacity: 1, duration: 0.45, immediateRender: false }, t - 0.10);
      mapRoute('#s7-route', '#s7-pin-b', t + 0.25, 0.90, {
        headSel: '#s7-head',
        pulseSel: '#s7-pulse',
        cx: isVert ? 681 : 884,
        cy: isVert ? 288 : 266,
        start: t + 0.95,
        end: t + 2.95
      });
      label('#s7-src', t + 0.40);
      fly('#s7-card1', t + 0.50, { from: { x: 40 }, dur: 0.48, floatAmp: 0 });
      fly('#s7-card2', t + 0.75, { from: { x: 40 }, dur: 0.48, floatAmp: 0 });
      counter('#s7-dist', t + 0.85, { from: 0, to: 2450, dur: 0.80, suffix: ' KM' });
      say('#s7-line', t + 0.65, { dur: 0.34, st: 0.04 });
    }

    // 08. Stat Compare (21 - 24s)
    {
      const t = enterSlot(7);
      if (isFull(7)) bleed('#s8-bg', t - 0.10, { dur: 0.60, fromScale: 1.05 });
      label('#s8-tag', t + 0.10);
      say('#s8-line', t + 0.20, { dur: 0.34, st: 0.04 });
      fly('#s8-row1', t + 0.35, { from: { x: -40 }, dur: 0.40, floatAmp: 0 });
      barGrow('#s8-bar1', t + 0.50, { pct: 28, dur: 0.65 });
      fly('#s8-row2', t + 0.55, { from: { x: -40 }, dur: 0.40, floatAmp: 0 });
      barGrow('#s8-bar2', t + 0.70, { pct: 86, dur: 0.75 });
      fly('#s8-row3', t + 0.75, { from: { x: -40 }, dur: 0.40, floatAmp: 0 });
      barGrow('#s8-bar3', t + 0.90, { pct: 56, dur: 0.70 });
      label('#s8-src', t + 1.15);
    }

    // 09. Scale Grid (SvgKit icons) (24 - 27s)
    {
      const t = enterSlot(8);
      if (isFull(8)) bleed('#s9-bg', t - 0.10, { dur: 0.60, fromScale: 1.05 });
      gridPop('#s9-matrix', t + 0.15, { st: 0.035, dimOthersAt: t + 1.05 });
      fly('#s9-card', t + 0.55, { from: { x: 40 }, dur: 0.48, floatAmp: 0 });
      fly('#s9-count', t + 0.75, { from: { y: 30 }, dur: 0.45, floatAmp: 0 });
      counter('#s9-num', t + 0.85, { from: isVert ? 12 : 15, to: 1, dur: 0.70 });
      say('#s9-line', t + 0.65, { dur: 0.34, st: 0.04 });
    }

    // 10. Quote Profile (27 - 30s)
    {
      const t = enterSlot(9);
      if (isFull(9)) {
        bleed('#s10-photo', t - 0.15, { dur: 0.65, fromScale: 1.07 });
      } else {
        fly('#s10-photo', t + 0.05, { from: { x: -50 }, dur: 0.55, floatAmp: 0 });
      }
      label('#s10-meta', t + 0.35);
      label('#s10-qmark', t + 0.45);
      say('#s10-line', t + 0.55, { dur: 0.34, st: 0.04 });
      label('#s10-src', t + 1.05);
    }

    // V1. Clip Letterbox (30 - 33s)
    {
      const t = enterSlot(10);
      label('#s11-loc', t + 0.15);
      label('#s11-tc', t + 0.20);
      fly('#s11-mon', t + 0.15, { from: { y: 40, scale: 0.97 }, dur: 0.55, floatAmp: 0 });
      label('#s11-src', t + 0.55);
      say('#s11-line', t + 0.65, { dur: 0.34, st: 0.04 });
      if (isVert) fly('#s11-card', t + 0.85, { from: { y: 30 }, dur: 0.45, floatAmp: 0 });
      clip('#s11-vid', { at: t, in: 0, out: 3.0, hold: true, tcSel: '#s11-tc' });
    }

    // V2. Clip Editorial Split (33 - 36s)
    {
      const t = enterSlot(11);
      if (isFull(11)) {
        bleed('#s12-vid', t - 0.15, { dur: 0.60, fromScale: 1.06 });
      } else {
        fly('#s12-vidbox', t + 0.05, { from: { x: -50 }, dur: 0.55, floatAmp: 0 });
      }
      label('#s12-tc', t + 0.25);
      label('#s12-src', t + 0.45);
      fly('#s12-card', t + 0.30, { from: { x: isFull(11) ? 0 : 50, y: isFull(11) ? 40 : 0 }, dur: 0.55, floatAmp: 0 });
      docHighlight('#s12-hl', t + 0.85, 0.36);
      if (!isVert) {
        fly('#s12-count', t + 0.55, { from: { y: 30 }, dur: 0.45, floatAmp: 0 });
        counter('#s12-num', t + 0.65, { from: 0, to: 48, dur: 0.80, suffix: ' JAM' });
      }
      say('#s12-line', t + 0.65, { dur: 0.34, st: 0.04 });
      clip('#s12-vid', { at: t, in: 0, out: 3.0, hold: true, tcSel: '#s12-tc' });
    }

    // V3. Clip Annotated (36 - 39s)
    {
      const t = enterSlot(12);
      bleed('#s13-media', t - 0.15, { dur: 0.60, fromScale: 1.06 });
      reticleLock('#s13-reticle', t + 0.35, { pulseSel: '#s13-ret-pulse', start: t + 0.85, end: t + 2.95 });
      fly('#s13-callout', t + 0.45, { from: { x: -40 }, dur: 0.50, floatAmp: 0 });
      label('#s13-loc', t + 0.25);
      label('#s13-tc', t + 0.30);
      label('#s13-src', t + 0.65);
      say('#s13-line', t + 0.70, { dur: 0.34, st: 0.04 });
      clip('#s13-media', { at: t, in: 0, out: 3.0, hold: true, tcSel: '#s13-tc' });
    }

    // V4. Clip Dual Compare (39 - 42s)
    {
      const t = enterSlot(13);
      if (isFull(13)) {
        bleed('#s14-left', t - 0.10, { dur: 0.55, fromScale: 1.06 });
        bleed('#s14-vid', t + 0.10, { dur: 0.55, fromScale: 1.06 });
      } else {
        fly('#s14-left', t + 0.05, { from: { x: isVert ? 0 : -50, y: isVert ? -30 : 0 }, dur: 0.50, floatAmp: 0 });
        fly('#s14-right', t + 0.25, { from: { x: isVert ? 0 : 50, y: isVert ? 30 : 0 }, dur: 0.50, floatAmp: 0 });
      }
      label('#s14-tag-l', t + 0.25);
      label('#s14-src-l', t + 0.40);
      label('#s14-tag-r', t + 0.45);
      label('#s14-tc', t + 0.50);
      label('#s14-src-r', t + 0.60);
      stampSlam('#s14-arrow', t + 0.75, { rot: 0, shakeAmp: 6 });
      say('#s14-line', t + 0.70, { dur: 0.34, st: 0.04 });
      clip('#s14-vid', { at: t, in: 0, out: 3.0, hold: true, tcSel: '#s14-tc' });
    }

    // 11 / #15. Line Chart (42 - 45s)
    {
      const t = enterSlot(14);
      if (isFull(14)) bleed('#s15-bg', t - 0.10, { dur: 0.60, fromScale: 1.05 });
      label('#s15-tag', t + 0.10);
      say('#s15-line', t + 0.18, { dur: 0.34, st: 0.04 });
      fly('#s15-box', t + 0.20, { from: { y: 40 }, dur: 0.48, floatAmp: 0 });
      chartReveal('#s15-curve', '#s15-clip', t + 0.40, {
        dur: 0.95,
        clipMaxW: isVert ? 780 : 1480,
        peakSel: '#s15-peak',
        peakAt: t + 1.05
      });
      label('#s15-src', t + 1.05);
    }

    // 12 / #16. Cutout Hero (45 - 48s)
    {
      const t = 45.0, s = slots[15];
      cam.whip(t, s.x, s.y, 1.0, 0.48, { blur: 18, axis: 'y' });
      if (isFull(15)) bleed('#s16-bg', t - 0.10, { dur: 0.60, fromScale: 1.06 });
      parallax('#s16-cutout', { dx: 0.14, dy: 0.06, anchor: s });
      label('#s16-kicker', t + 0.15);
      fly('#s16-cutout', t + 0.18, { from: { y: 64, scale: 0.96 }, dur: 0.52, floatAmp: 0 });
      splitAround('#s16-txt-l', '#s16-txt-r', t + 0.36, { dist: 76, dur: 0.50 });
      clusterPop(['#s16-b1', '#s16-b2', '#s16-b3'], t + 0.72, { st: 0.09, dur: 0.36 });
      label('#s16-src', t + 1.05);
    }

    // 13 / #17. Chapter Poster (48 - 51s)
    {
      const t = 48.0, s = slots[16];
      spliceFlash(t - 0.12, { dur: 0.32, tone: 'crimson' });
      cam.whip(t, s.x, s.y, 1.0, 0.46, { blur: 20, axis: 'x' });
      bleed('#s17-bg', t - 0.08, { dur: 0.55, fromScale: 1.06, opacity: 0.38 });
      label('#s17-tag', t + 0.18);
      say('#s17-line', t + 0.30, { dur: 0.36, st: 0.045 });
      label('#s17-sub', t + 0.70);
      if (document.getElementById('s17-photo')) {
        fly('#s17-photo', t + 0.25, { from: { x: isVert ? 0 : 60, y: isVert ? 50 : 0 }, dur: 0.52, floatAmp: 0 });
      }
      label('#s17-src', t + 0.95);
    }

    // 14 / #18. Collage Spread (51 - 54s)
    {
      const t = enterSlot(17);
      fly('#s18-pa', t + 0.10, { from: { x: -60, y: 24, rotate: -6 }, dur: 0.50, floatAmp: 0 });
      tl.to('#s18-pa', { rotate: -2.4, duration: 0.01 }, t + 0.60);
      label('#s18-src-a', t + 0.40);
      fly('#s18-pb', t + 0.28, { from: { x: 60, y: 30, rotate: 6 }, dur: 0.50, floatAmp: 0 });
      tl.to('#s18-pb', { rotate: 2.2, duration: 0.01 }, t + 0.78);
      label('#s18-src-b', t + 0.55);
      label('#s18-tag', t + 0.20);
      fly('#s18-quote', t + 0.35, { from: { y: 40 }, dur: 0.50, floatAmp: 0 });
      docHighlight('#s18-hl', t + 0.88, 0.38);
      say('#s18-line', t + 0.55, { dur: 0.34, st: 0.045 });
    }

    // 15 / #19. Recap Web (54 - 57s)
    {
      const t = enterSlot(18);
      label('#s19-tag', t + 0.12);
      say('#s19-line', t + 0.18, { dur: 0.34, st: 0.04 });
      clusterPop(['#s19-n1', '#s19-n2', '#s19-n3', '#s19-n4'], t + 0.30, { st: 0.08, dur: 0.36 });
      drawPath('#s19-w1', t + 0.65, { dur: 0.45 });
      drawPath('#s19-w2', t + 0.72, { dur: 0.45 });
      drawPath('#s19-w3', t + 0.79, { dur: 0.45 });
      drawPath('#s19-w4', t + 0.86, { dur: 0.45 });
      fly('#s19-anchor', t + 0.95, { from: { y: 40, scale: 0.94 }, dur: 0.46, floatAmp: 0 });
    }

    kit.finalize();
  }

  global.buildCatalogStage = buildCatalogStage;
})(window);

/* =========================================================================
   Timeline Katalog Layout Full-Bleed Long 16:9 (catalog-16x9-c.html)
   10 layout c-* x 4 detik = 40 detik. Tiap slot punya event baru <= 2 detik
   (hook Long <= 3,5 detik) agar lolos tempo-check.mjs --long. Slot 6-10 ada
   di baris kedua dunia (top 2400).
   ========================================================================= */
(function (global) {
  'use strict';

  const SEG = [
    'Fullbleed foto mengisi layar.',
    'Bignum angka raksasa tampil.',
    'Split dulu dan kini.',
    'Word slam menghantam layar.',
    'Map zoom ke lokasi.',
    'Klip rekaman penuh layar.',
    'Profil tokoh dan kutipan.',
    'Dokumen digulir ke pasal.',
    'Kronologi bergeser mendatar.',
    'Tiga panel foto sejajar.'
  ];
  const VO_CATALOG_C = {
    segments: SEG.map((t, i) => ({ a: i * 4 + 0.3, b: i * 4 + 3.7, t }))
  };

  function buildCatalogCStage() {
    const kit = global.StudioKit.createStage({
      W: 1920,
      H: 1080,
      dur: 40.0,
      offsetSec: 0,
      safeBottom: 110,
      voAlign: global.VO_ALIGN || VO_CATALOG_C,
      subMode: 'editorial'
    });

    const {
      tl, cam, slotOf, fly, say, unsay, label, unlabel, counter, mapRoute,
      stampSlam, kenBurns, maskWipe, wordSlam,
      clip, docHighlight, redactReveal, barGrow
    } = kit;

    const slots = [];
    for (let i = 1; i <= 10; i++) slots.push(slotOf(`#s${i}`));

    function enterSlot(idx) {
      const t0 = idx * 4.0;
      const s = slots[idx];
      if (idx === 0) {
        tl.set(cam.state, { x: s.x, y: s.y - 30, z: 1.18, onUpdate: cam.apply }, 0);
        cam.settle(0, s.x, s.y, 1.12, 0.65);
        cam.home(0.75, s.x, s.y, 0.65);
      } else {
        cam.into(t0, s.x, s.y - 30, 1.2, 0.55);
        cam.settle(t0, s.x, s.y, 1.12, 0.65);
        cam.home(t0 + 0.70, s.x, s.y, 0.65);
      }
      return { t: t0, s };
    }

    // C1. c-fullbleed (0 - 4s)
    {
      const { t, s } = enterSlot(0);
      kenBurns('#s1-media', t, t + 4, { to: { scale: 1.12, x: -40, y: -20 } });
      label('#s1-tag', t + 0.20);
      say('#s1-key', t + 0.45, { dur: 0.36, st: 0.05 });
      label('#s1-src', t + 0.80);
      cam.punch(t + 2.30, s.x, s.y + 40, 1.06, 0.30);
    }

    // C2. c-bignum (4 - 8s)
    {
      const { t, s } = enterSlot(1);
      kenBurns('#s2-media', t, t + 4, { from: { scale: 1.1, x: 0, y: 0 }, to: { scale: 1.0, x: 0, y: 0 } });
      label('#s2-tag', t + 0.20);
      fly('#s2-num', t + 0.30, { from: { x: -60, y: 0, scale: 0.86 }, dur: 0.40, floatAmp: 0 });
      counter('#s2-num', t + 0.35, { from: 0, to: 4000, dur: 1.2 });
      label('#s2-label', t + 1.10);
      label('#s2-src', t + 1.20);
      cam.punch(t + 2.40, s.x, s.y + 30, 1.06, 0.30);
    }

    // C3. c-split (8 - 12s)
    {
      const { t, s } = enterSlot(2);
      maskWipe('#s3-pane-a', t + 0.10, { dir: 'right', dur: 0.45 });
      maskWipe('#s3-pane-b', t + 0.60, { dir: 'left', dur: 0.45 });
      kenBurns('#s3-img-a', t, t + 4, { to: { scale: 1.1, x: -20, y: 0 } });
      kenBurns('#s3-img-b', t, t + 4, { to: { scale: 1.1, x: 20, y: 0 } });
      label('#s3-src', t + 0.90);
      stampSlam('#s3-stamp', t + 1.20, { rot: -5, shakeAmp: 8 });
      cam.punch(t + 2.60, s.x, s.y - 60, 1.06, 0.30);
    }

    // C4. c-word-slam (12 - 16s)
    {
      const { t, s } = enterSlot(3);
      label('#s4-tag', t + 0.20);
      wordSlam('#s4-slam', t + 0.50, { scaleFrom: 2.2, dur: 0.32, shakeAmp: 8 });
      cam.punch(t + 2.20, s.x, s.y, 1.08, 0.30);
    }

    // C5. c-map-zoom (16 - 20s)
    {
      const { t, s } = enterSlot(4);
      label('#s5-tag', t + 0.20);
      say('#s5-key', t + 0.40, { dur: 0.36, st: 0.05 });
      label('#s5-src', t + 0.60);
      mapRoute('#s5-route', '#s5-pin', t + 0.90, 1.00, { pulseSel: '#s5-pulse', cx: 1400, cy: 400, start: t + 1.8, end: t + 4.0 });
      cam.punch(t + 2.20, s.left + 1400, s.top + 400, 1.8, 0.24);
      cam.cut(t + 3.30, s.x, s.y, 1.0);
      unsay('#s5-key', t + 3.40);
      unlabel(['#s5-tag', '#s5-src'], t + 3.40);
    }

    // C6. c-clip (20 - 24s)
    {
      const { t, s } = enterSlot(5);
      tl.set('#s6-vid', { scale: 1.0, x: 0, y: 0 }, 0);
      kenBurns('#s6-vid', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: -24, y: 0 } });
      clip('#s6-vid', { at: t, tcSel: '#s6-tc' });
      label('#s6-tag', t + 0.20);
      say('#s6-key', t + 0.45, { dur: 0.36, st: 0.05 });
      label(['#s6-rec', '#s6-tc'], t + 0.70);
      label('#s6-src', t + 0.95);
      cam.punch(t + 2.40, s.x, s.y + 30, 1.06, 0.30);
    }

    // C7. c-profile (24 - 28s)
    {
      const { t, s } = enterSlot(6);
      tl.set('#s7-media', { scale: 1.0, x: 0, y: 0 }, 0);
      kenBurns('#s7-media', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: -20, y: 0 } });
      label('#s7-quote', t + 0.25, 0.45);
      say('#s7-name', t + 0.55, { dur: 0.36, st: 0.05 });
      label('#s7-meta', t + 1.05);
      label('#s7-src', t + 1.25);
      cam.punch(t + 2.40, s.x, s.y, 1.06, 0.30);
    }

    // C8. c-doc-scroll (28 - 32s)
    {
      const { t } = enterSlot(7);
      label('#s8-tag', t + 0.20);
      say('#s8-key', t + 0.40, { dur: 0.36, st: 0.05 });
      label(['#s8-ref', '#s8-src'], t + 0.80);
      tl.set('#s8-sheet', { y: 0 }, 0);
      tl.fromTo('#s8-sheet', { y: 0 }, { y: -220, duration: 1.7, ease: 'power2.inOut', immediateRender: false }, t + 0.45);
      docHighlight('#s8-hl', t + 2.20, 0.45);
      redactReveal('#s8-red', t + 2.90);
    }

    // C9. c-timeline-pan (32 - 36s)
    {
      const { t, s } = enterSlot(8);
      label('#s9-tag', t + 0.15);
      label('#s9-n1', t + 0.25);
      barGrow('#s9-fill-a', t + 0.45, { axis: 'x', dur: 0.55 });
      label('#s9-n2', t + 0.95, 0.42);
      label('#s9-src', t + 1.15);
      cam.look(t + 1.55, s.x + 40, s.y, 1.03, 1.8);
      barGrow('#s9-fill-b', t + 2.10, { axis: 'x', dur: 0.55 });
      label('#s9-n3', t + 2.60);
    }

    // C10. c-triptych (36 - 40s)
    {
      const { t, s } = enterSlot(9);
      maskWipe('#s10-p1', t + 0.10, { dir: 'up', dur: 0.42 });
      maskWipe('#s10-p2', t + 0.55, { dir: 'down', dur: 0.42 });
      maskWipe('#s10-p3', t + 1.00, { dir: 'up', dur: 0.42 });
      tl.set(['#s10-img-1', '#s10-img-2', '#s10-img-3'], { scale: 1.0, x: 0, y: 0 }, 0);
      kenBurns('#s10-img-1', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: 0, y: -18 } });
      kenBurns('#s10-img-2', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.10, x: 0, y: 18 } });
      kenBurns('#s10-img-3', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: 0, y: -18 } });
      label('#s10-src', t + 1.30);
      cam.punch(t + 2.50, s.x, s.y, 1.04, 0.30);
    }

    kit.finalize();
  }

  global.buildCatalogCStage = buildCatalogCStage;
})(window);

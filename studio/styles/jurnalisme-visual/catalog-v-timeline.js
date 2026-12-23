/* =========================================================================
   Timeline Katalog Layout Native Short 9:16 (catalog-9x16-v.html)
   10 layout v-* x 4 detik = 40 detik. Tiap slot punya event baru <= 2 detik
   (hook <= 2,5 detik) agar lolos tempo-check.mjs. Slot 6-10 ada di baris
   kedua dunia (top 2400). v-loop-close sengaja terakhir: frame 40 dtk = frame 0.
   ========================================================================= */
(function (global) {
  'use strict';

  const SEG = [
    'Fullbleed foto penuh layar.',
    'Bignum angka raksasa tampil.',
    'Stack dulu dan kini.',
    'Word slam menghantam layar.',
    'Map zoom ke lokasi.',
    'Klip rekaman asli diputar.',
    'Dokumen digulir ke pasal.',
    'Tahun demi tahun turun.',
    'Profil tokoh dan kutipan.',
    'Penutup kembali ke awal.'
  ];
  const VO_CATALOG_V = {
    segments: SEG.map((t, i) => ({ a: i * 4 + 0.3, b: i * 4 + 3.7, t }))
  };

  function buildCatalogVStage() {
    const kit = global.StudioKit.createStage({
      W: 1080,
      H: 1920,
      dur: 40.0,
      offsetSec: 0,
      safeBottom: 400,
      voAlign: global.VO_ALIGN || VO_CATALOG_V,
      subMode: 'kinetic',
      maxWords: 4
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
        tl.set(cam.state, { x: s.x, y: s.y - 40, z: 1.18, onUpdate: cam.apply }, 0);
        cam.settle(0, s.x, s.y, 1.12, 0.65);
        cam.home(0.75, s.x, s.y, 0.65);
      } else {
        cam.into(t0, s.x, s.y - 40, 1.2, 0.55);
        cam.settle(t0, s.x, s.y, 1.12, 0.65);
        cam.home(t0 + 0.70, s.x, s.y, 0.65);
      }
      return { t: t0, s };
    }

    // V1. v-fullbleed (0 - 4s)
    {
      const { t, s } = enterSlot(0);
      kenBurns('#s1-media', t, t + 4, { to: { scale: 1.14, x: 0, y: -40 } });
      label('#s1-tag', t + 0.20);
      say('#s1-key', t + 0.45, { dur: 0.36, st: 0.05 });
      label('#s1-src', t + 0.80);
      cam.punch(t + 2.30, s.x, s.y + 180, 1.08, 0.30);
    }

    // V2. v-bignum (4 - 8s)
    {
      const { t, s } = enterSlot(1);
      kenBurns('#s2-media', t, t + 4, { from: { scale: 1.1, x: 0, y: 0 }, to: { scale: 1.0, x: 0, y: 0 } });
      label('#s2-tag', t + 0.20);
      fly('#s2-num', t + 0.30, { from: { x: 0, y: 0, scale: 0.82 }, dur: 0.40, floatAmp: 0 });
      counter('#s2-num', t + 0.35, { from: 0, to: 4000, dur: 1.2 });
      label('#s2-label', t + 1.10);
      label('#s2-src', t + 1.20);
      cam.punch(t + 2.40, s.x, s.y + 140, 1.10, 0.30);
    }

    // V3. v-stack (8 - 12s)
    {
      const { t, s } = enterSlot(2);
      maskWipe('#s3-pane-a', t + 0.10, { dir: 'down', dur: 0.45 });
      maskWipe('#s3-pane-b', t + 0.60, { dir: 'up', dur: 0.45 });
      kenBurns('#s3-img-a', t, t + 4, { to: { scale: 1.1, x: 0, y: -20 } });
      kenBurns('#s3-img-b', t, t + 4, { to: { scale: 1.1, x: 0, y: 20 } });
      label('#s3-src', t + 0.90);
      stampSlam('#s3-stamp', t + 1.20, { rot: -5, shakeAmp: 8 });
      cam.punch(t + 2.60, s.x, s.y + 140, 1.06, 0.30);
    }

    // V4. v-word-slam (12 - 16s)
    {
      const { t, s } = enterSlot(3);
      label('#s4-tag', t + 0.20);
      wordSlam('#s4-slam', t + 0.50, { scaleFrom: 2.2, dur: 0.32, shakeAmp: 8 });
      cam.punch(t + 2.20, s.x, s.y, 1.08, 0.30);
    }

    // V5. v-map-zoom (16 - 20s)
    {
      const { t, s } = enterSlot(4);
      label('#s5-tag', t + 0.20);
      say('#s5-key', t + 0.40, { dur: 0.36, st: 0.05 });
      label('#s5-src', t + 0.60);
      mapRoute('#s5-route', '#s5-pin', t + 0.90, 1.00, { pulseSel: '#s5-pulse', cx: 780, cy: 720, start: t + 1.8, end: t + 4.0 });
      cam.punch(t + 2.20, s.left + 780, s.top + 720, 1.8, 0.24);
      cam.cut(t + 3.30, s.x, s.y, 1.0);
      unsay('#s5-key', t + 3.40);
      unlabel(['#s5-tag', '#s5-src'], t + 3.40);
    }

    // V6. v-clip (20 - 24s)
    {
      const { t, s } = enterSlot(5);
      kenBurns('#s6-fill', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: 0, y: 0 } });
      kenBurns('#s6-vid', t, t + 4, { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: -24, y: 0 } });
      clip('#s6-vid', { at: t, tcSel: '#s6-tc' });
      label('#s6-tag', t + 0.20);
      maskWipe('#s6-frame', t + 0.25, { dir: 'right', dur: 0.45 });
      say('#s6-key', t + 0.45, { dur: 0.36, st: 0.05 });
      label(['#s6-rec', '#s6-tc'], t + 0.75);
      label('#s6-loc', t + 1.05);
      label('#s6-src', t + 1.25);
      cam.punch(t + 2.40, s.x, s.y + 60, 1.06, 0.30);
    }

    // V7. v-doc-scroll (24 - 28s)
    {
      const { t } = enterSlot(6);
      label('#s7-tag', t + 0.20);
      label('#s7-src', t + 0.50);
      tl.set('#s7-sheet', { y: 0 }, 0);
      tl.fromTo('#s7-sheet', { y: 0 }, { y: -450, duration: 1.9, ease: 'power2.inOut', immediateRender: false }, t + 0.30);
      docHighlight('#s7-hl', t + 2.25, 0.45);
      redactReveal('#s7-red', t + 2.95);
    }

    // V8. v-timeline-drop (28 - 32s)
    {
      const { t, s } = enterSlot(7);
      label('#s8-n1', t + 0.20);
      barGrow('#s8-fill-a', t + 0.45, { axis: 'y', dur: 0.55 });
      label('#s8-n2', t + 0.95, 0.42);
      cam.look(t + 1.40, s.x, s.y + 60, 1.04, 2.0);
      barGrow('#s8-fill-b', t + 2.05, { axis: 'y', dur: 0.55 });
      label('#s8-n3', t + 2.55);
    }

    // V9. v-profile (32 - 36s)
    {
      const { t, s } = enterSlot(8);
      kenBurns('#s9-media', t, t + 4, { to: { scale: 1.1, x: 0, y: -30 } });
      label('#s9-quote', t + 0.30, 0.45);
      say('#s9-name', t + 0.60, { dur: 0.36, st: 0.05 });
      label('#s9-meta', t + 1.10);
      label('#s9-src', t + 1.30);
      cam.punch(t + 2.40, s.x, s.y, 1.06, 0.30);
    }

    // V10. v-loop-close (36 - 40s): jawaban, teks keluar, lalu kembali ke keadaan frame 0
    {
      const { t, s } = enterSlot(9);
      tl.set('#s10-media', { scale: 1.14, x: 0, y: -40 }, 0);
      kenBurns('#s10-media', t, t + 4, { from: { scale: 1.14, x: 0, y: -40 }, to: { scale: 1.0, x: 0, y: 0 } });
      label('#s10-q', t + 0.20);
      say('#s10-key', t + 0.50, { dur: 0.36, st: 0.05 });
      label('#s10-src', t + 0.80);
      unsay('#s10-key', t + 3.10);
      unlabel(['#s10-q', '#s10-src'], t + 3.10);
      cam.look(t + 2.60, s.x, s.y - 40, 1.18, 1.40);
    }

    kit.finalize();
  }

  global.buildCatalogVStage = buildCatalogVStage;
})(window);

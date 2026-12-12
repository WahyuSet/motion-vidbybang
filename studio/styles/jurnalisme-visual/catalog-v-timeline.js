/* =========================================================================
   Timeline Katalog Layout Native Short 9:16 (catalog-9x16-v.html)
   6 layout v-* x 4 detik = 24 detik. Tiap slot punya event baru <= 2 detik
   (hook <= 2,5 detik) agar lolos tempo-check.mjs.
   ========================================================================= */
(function (global) {
  'use strict';

  const SEG = [
    'Fullbleed foto penuh layar.',
    'Bignum angka raksasa tampil.',
    'Detail punch menukik detail.',
    'Stack dulu dan kini.',
    'Word slam menghantam layar.',
    'Map zoom ke lokasi.'
  ];
  const VO_CATALOG_V = {
    segments: SEG.map((t, i) => ({ a: i * 4 + 0.3, b: i * 4 + 3.7, t }))
  };

  function buildCatalogVStage() {
    if (global.SvgKit) {
      const r3 = document.getElementById('s3-reticle-svg');
      if (r3) r3.innerHTML = global.SvgKit.reticleSvg({ idPulse: 's3-ret-pulse', variant: 'box' });
    }

    const kit = global.StudioKit.createStage({
      W: 1080,
      H: 1920,
      dur: 24.0,
      offsetSec: 0,
      safeBottom: 400,
      voAlign: global.VO_ALIGN || VO_CATALOG_V,
      subMode: 'kinetic',
      maxWords: 4
    });

    const {
      tl, cam, slotOf, fly, say, unsay, label, unlabel, counter, mapRoute,
      stampSlam, reticleLock, kenBurns, maskWipe, wordSlam
    } = kit;

    const slots = [];
    for (let i = 1; i <= 6; i++) slots.push(slotOf(`#s${i}`));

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
      cam.punch(t + 2.40, s.x, s.y - 140, 1.10, 0.30);
    }

    // V3. v-detail-punch (8 - 12s)
    {
      const { t, s } = enterSlot(2);
      kenBurns('#s3-media', t, t + 4, { to: { scale: 1.08, x: -20, y: 0 } });
      label('#s3-tag', t + 0.20);
      say('#s3-key', t + 0.40, { dur: 0.36, st: 0.05 });
      label('#s3-src', t + 0.70);
      reticleLock('#s3-reticle', t + 1.00, { dur: 0.50, pulseSel: '#s3-ret-pulse' });
      // Teks overlay ikut membesar saat punch-in: sembunyikan dulu agar tidak jatuh ke safe zone
      unsay('#s3-key', t + 1.90);
      unlabel('#s3-tag', t + 1.90);
      unlabel('#s3-src', t + 1.90);
      cam.punch(t + 2.20, s.left + 760, s.top + 610, 2.0, 0.24);
      cam.cut(t + 3.20, s.x, s.y, 1.0);
    }

    // V4. v-stack (12 - 16s)
    {
      const { t, s } = enterSlot(3);
      maskWipe('#s4-pane-a', t + 0.10, { dir: 'down', dur: 0.45 });
      maskWipe('#s4-pane-b', t + 0.60, { dir: 'up', dur: 0.45 });
      kenBurns('#s4-img-a', t, t + 4, { to: { scale: 1.1, x: 0, y: -20 } });
      kenBurns('#s4-img-b', t, t + 4, { to: { scale: 1.1, x: 0, y: 20 } });
      label('#s4-src', t + 0.90);
      stampSlam('#s4-stamp', t + 1.20, { rot: -5, shakeAmp: 8 });
      cam.punch(t + 2.60, s.x, s.y + 140, 1.06, 0.30);
    }

    // V5. v-word-slam (16 - 20s)
    {
      const { t, s } = enterSlot(4);
      label('#s5-tag', t + 0.20);
      wordSlam('#s5-slam', t + 0.50, { scaleFrom: 2.2, dur: 0.32, shakeAmp: 8 });
      cam.punch(t + 2.20, s.x, s.y, 1.08, 0.30);
    }

    // V6. v-map-zoom (20 - 24s)
    {
      const { t, s } = enterSlot(5);
      label('#s6-tag', t + 0.20);
      say('#s6-key', t + 0.40, { dur: 0.36, st: 0.05 });
      label('#s6-src', t + 0.60);
      mapRoute('#s6-route', '#s6-pin', t + 0.90, 1.00, { pulseSel: '#s6-pulse', cx: 780, cy: 720, start: t + 1.8, end: t + 4.0 });
      unsay('#s6-key', t + 1.90);
      unlabel('#s6-tag', t + 1.90);
      unlabel('#s6-src', t + 1.90);
      cam.punch(t + 2.20, s.left + 780, s.top + 720, 1.8, 0.24);
      cam.cut(t + 3.30, s.x, s.y, 1.0);
    }

    kit.finalize();
  }

  global.buildCatalogVStage = buildCatalogVStage;
})(window);

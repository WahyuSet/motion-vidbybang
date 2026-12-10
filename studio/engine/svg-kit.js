/* =========================================================================
   Bang Motion Studio - Pustaka Komponen SVG Editorial (svg-kit.js)
   100% offline, bebas CORS file://, seragam dengan identitas Midnight Archival.
   ========================================================================= */
(function (global) {
  'use strict';

  const ICONS = {
    kapal: 'M3 16l2 4h14l2-4H3zm3-2h12V8l-6-4-6 4v6z',
    benteng: 'M3 20V7h3v3h3V7h6v3h3V7h3v13H3zm7-3h4v-5h-4v5z',
    pasukan: 'M12 3a6 6 0 00-6 6v4l-2 2v4h16v-4l-2-2V9a6 6 0 00-6-6zm-3 8h6v2H9v-2z',
    meriam: 'M4 13l11-5 2 4-11 5-2-4zm12-1a4 4 0 110 8 4 4 0 010-8zm-10 5h6v3H6v-3z',
    koin: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 3a6 6 0 110 12 6 6 0 010-12zm-1 3h2v6h-2V9z',
    arsip: 'M5 3h10l4 4v14H5V3zm9 1.5V8h3.5L14 4.5zM8 11h8v2H8v-2zm0 4h8v2H8v-2z',
    menara: 'M9 3h6l1 4h-8l1-4zm-1 6h8l2 12H6L8 9zm3 4v4h2v-4h-2z',
    kereta: 'M6 4h12a2 2 0 012 2v10a2 2 0 01-2 2l2 2h-3l-2-2H9l-2 2H4l2-2a2 2 0 01-2-2V6a2 2 0 012-2zm1 4v4h10V8H7z',
    pesawat: 'M12 2l2 7 7 3v2l-7-1v5l3 2v2l-5-1-5 1v-2l3-2v-5l-7 1v-2l7-3 2-7z',
    kompas: 'M12 2a10 10 0 100 20 10 10 0 000-20zm4 6l-2.5 6.5L7 17l2.5-6.5L16 8z',
    surat: 'M3 5h18v14H3V5zm2 2l7 5 7-5H5zm7 7l-7-5v8h14V9l-7 5z',
    target: 'M11 2h2v3a7 7 0 016 6h3v2h-3a7 7 0 01-6 6v3h-2v-3a7 7 0 01-6-6H2v-2h3a7 7 0 016-6V2zm1 6a4 4 0 100 8 4 4 0 000-8z',
    jangkar: 'M11 3a3 3 0 112 5.24V10h3v2h-3v6.92A6.01 6.01 0 0017.92 14H16l3-3 3 3h-2.06A8.01 8.01 0 0112 21a8.01 8.01 0 01-7.94-7H2l3-3 3 3H6.08A6.01 6.01 0 0011 18.92V12H8v-2h3V8.24A3 3 0 0111 3z',
    timbangan: 'M11 3h2v2h6v2h-1.2l2.7 6h-6.2l2.7-6H13v11h4v2H7v-2h4V7H7.2l2.7 6H3.7l2.7-6H5V5h6V3z',
    mahkota: 'M3 18h18v2H3v-2zm0-2L5 7l4.5 4L12 5l2.5 6L19 7l2 9H3z'
  };

  function iconSvg(name, { size = 54, cls = '' } = {}) {
    const d = ICONS[name] || ICONS.kapal;
    const c = cls ? ` class="${cls}"` : '';
    return `<svg${c} viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  }

  function mountIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach(el => {
      const name = el.getAttribute('data-icon');
      const size = Number(el.getAttribute('data-icon-size') || 54);
      el.innerHTML = iconSvg(name, { size });
    });
  }

  function reticleSvg({ idPulse = '', variant = 'circle', size = 280, tone = '#E2A83B' } = {}) {
    const pulse = idPulse
      ? `<circle id="${idPulse}" cx="140" cy="140" r="24" fill="none" stroke="${tone}" stroke-width="4" opacity="0.7"/>`
      : '';
    const inner = variant === 'box'
      ? `<rect x="44" y="44" width="192" height="192" fill="none" stroke="${tone}" stroke-width="4" stroke-dasharray="18 12"/>`
      : `<circle cx="140" cy="140" r="106" fill="none" stroke="rgba(226,168,59,0.45)" stroke-width="3" stroke-dasharray="4 10"/>` +
        `<circle cx="140" cy="140" r="88" fill="none" stroke="${tone}" stroke-width="4" stroke-dasharray="28 16 8 16"/>`;
    return (
      `<svg viewBox="0 0 280 280" width="${size}" height="${size}" aria-hidden="true">` +
        `${pulse}${inner}` +
        `<path d="M 24 66 L 24 24 L 66 24 M 214 24 L 256 24 L 256 66 M 256 214 L 256 256 L 214 256 M 66 256 L 24 256 L 24 214" fill="none" stroke="#F0ECE2" stroke-width="5"/>` +
        `<circle cx="140" cy="140" r="10" fill="#D94632"/>` +
        `<line x1="94" y1="140" x2="122" y2="140" stroke="${tone}" stroke-width="4"/>` +
        `<line x1="158" y1="140" x2="186" y2="140" stroke="${tone}" stroke-width="4"/>` +
        `<line x1="140" y1="94" x2="140" y2="122" stroke="${tone}" stroke-width="4"/>` +
        `<line x1="140" y1="158" x2="140" y2="186" stroke="${tone}" stroke-width="4"/>` +
      `</svg>`
    );
  }

  function compassSvg({ size = 84 } = {}) {
    return (
      `<svg viewBox="0 0 84 84" width="${size}" height="${size}" aria-hidden="true">` +
        `<circle cx="42" cy="42" r="34" fill="rgba(13,17,23,0.82)" stroke="rgba(240,236,226,0.34)" stroke-width="2"/>` +
        `<circle cx="42" cy="42" r="24" fill="none" stroke="rgba(226,168,59,0.28)" stroke-width="1.5" stroke-dasharray="3 5"/>` +
        `<polygon points="42,10 49,42 42,35 35,42" fill="#E2A83B"/>` +
        `<polygon points="42,74 49,42 42,49 35,42" fill="#B8C0CC"/>` +
        `<polygon points="72,42 42,46 47,42 42,38" fill="rgba(240,236,226,0.45)"/>` +
        `<polygon points="12,42 42,46 37,42 42,38" fill="rgba(240,236,226,0.45)"/>` +
        `<circle cx="42" cy="42" r="4" fill="#F0ECE2"/>` +
      `</svg>`
    );
  }

  function pushpinSvg(x, y, { tone = 'danger', r = 12 } = {}) {
    const fill = tone === 'accent' ? '#E2A83B' : '#D94632';
    const hi = tone === 'accent' ? '#FFF0BE' : '#FFA69A';
    return (
      `<g filter="url(#jk-wire-shadow)">` +
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#0D1117" stroke-width="3"/>` +
        `<circle cx="${x - r * 0.28}" cy="${y - r * 0.28}" r="${(r * 0.3).toFixed(1)}" fill="${hi}"/>` +
      `</g>`
    );
  }

  function chartPath(values, { x0 = 110, y0 = 56, w = 1380, h = 290, maxY = null, smooth = true } = {}) {
    if (!Array.isArray(values) || values.length < 2) return { lineD: '', areaD: '', pts: [] };
    const ceiling = maxY != null ? maxY : Math.max(...values) * 1.12;
    const stepX = w / (values.length - 1);
    const pts = values.map((v, i) => ({
      x: Number((x0 + i * stepX).toFixed(1)),
      y: Number((y0 + h - (Math.max(0, v) / Math.max(1e-6, ceiling)) * h).toFixed(1)),
      v
    }));

    let lineD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (smooth) {
        const cx = ((a.x + b.x) / 2).toFixed(1);
        lineD += ` C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`;
      } else {
        lineD += ` L ${b.x} ${b.y}`;
      }
    }
    const baseY = (y0 + h).toFixed(1);
    const areaD = `${lineD} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
    return { lineD, areaD, pts };
  }

  function cutoutPlaceholderSvg({ tone = 'dark' } = {}) {
    const body = tone === 'light' ? '#1A2230' : '#263345';
    const coat = tone === 'light' ? '#10151E' : '#16202E';
    const rim = tone === 'light' ? '#B57816' : '#E2A83B';
    const shirt = tone === 'light' ? '#EAE3D2' : '#F0ECE2';
    return (
      `<svg viewBox="0 0 420 520" width="420" height="520" aria-hidden="true">` +
        `<defs>` +
          `<linearGradient id="jk-cut-g" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0%" stop-color="${body}"/>` +
            `<stop offset="100%" stop-color="${coat}"/>` +
          `</linearGradient>` +
        `</defs>` +
        `<ellipse cx="210" cy="146" rx="74" ry="88" fill="url(#jk-cut-g)" stroke="${rim}" stroke-width="4"/>` +
        `<path d="M 134 128 C 142 66, 278 66, 286 128 C 266 96, 154 96, 134 128 Z" fill="${coat}"/>` +
        `<path d="M 176 226 L 244 226 L 254 274 L 166 274 Z" fill="${body}"/>` +
        `<path d="M 52 512 C 58 346, 114 268, 174 256 L 210 318 L 246 256 C 306 268, 362 346, 368 512 Z" fill="url(#jk-cut-g)" stroke="${rim}" stroke-width="4"/>` +
        `<polygon points="174,256 210,336 246,256 224,256 210,296 196,256" fill="${shirt}"/>` +
        `<polygon points="202,292 218,292 224,412 210,436 196,412" fill="#D94632"/>` +
        `<line x1="88" y1="512" x2="332" y2="512" stroke="${rim}" stroke-width="6"/>` +
      `</svg>`
    );
  }

  global.SvgKit = { ICONS, iconSvg, mountIcons, reticleSvg, compassSvg, pushpinSvg, chartPath, cutoutPlaceholderSvg };
})(window);

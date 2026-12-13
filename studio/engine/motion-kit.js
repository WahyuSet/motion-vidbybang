/* =========================================================================
   Bang Motion Studio — Core Motion Kit (motion-kit.js)
   100% deterministik terhadap tl.time(), mendukung multi-bab (offsetSec),
   subtitle HUD Editorial Bar & Kinetic Word-Highlight, serta Safe Zone bawah.
   ========================================================================= */
(function (global) {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const VERT = { ax: 0.1, ay: 1 };
  const HORZ = { ax: 1, ay: 0.1 };

  function chunkWords(words, maxWords) {
    const out = [];
    for (let i = 0; i < words.length; i += maxWords) {
      const slice = words.slice(i, i + maxWords);
      if (slice.length) {
        out.push({ a: slice[0].a, b: slice[slice.length - 1].b, words: slice });
      }
    }
    return out;
  }

  function expandSegmentWords(seg) {
    if (Array.isArray(seg.words) && seg.words.length) return seg.words;
    const tokens = String(seg.t || '').trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const span = Math.max(0.1, (seg.b || 0) - (seg.a || 0));
    const step = span / tokens.length;
    return tokens.map((w, i) => ({
      w,
      a: seg.a + i * step,
      b: seg.a + (i + 1) * step
    }));
  }

  function createStage(opts = {}) {
    const W = opts.W || 1920;
    const H = opts.H || 1080;
    const DUR = Number(opts.dur || 15);
    const OFFSET = Number(opts.offsetSec || 0);
    const safeBottom = Number(opts.safeBottom || (H > W ? 400 : 110));
    const subMode = opts.subMode || (H > W ? 'kinetic' : 'editorial');
    const maxWords = opts.maxWords || 4;

    const stage = $('#stage');
    const rig = $('#world');
    const shakeEl = $('#shakeWrap');
    const grainEl = $('#grain');
    const subEl = $('#sub');
    const defs = $('#filters defs');

    stage.style.width = `${W}px`;
    stage.style.height = `${H}px`;
    stage.classList.remove('ratio-16x9', 'ratio-9x16');
    stage.classList.add(H > W ? 'ratio-9x16' : 'ratio-16x9');

    function fit() {
      const s = Math.min(innerWidth / W, innerHeight / H);
      stage.style.transform = `translate(-50%,-50%) scale(${s})`;
    }
    addEventListener('resize', fit);
    fit();

    /* --- Preset Filter & Marker SVG Arsip Deterministik (seed tetap, nol flicker) --- */
    function ensureArchivalFilters() {
      if (!defs || $('#jk-stamp-ink', defs)) return;
      const NS = 'http://www.w3.org/2000/svg';
      const tpl = document.createElementNS(NS, 'g');
      tpl.innerHTML =
        '<filter id="jk-stamp-ink" x="-10%" y="-15%" width="120%" height="130%">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="14" result="noise"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="rough"/>' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.58" numOctaves="2" seed="7" result="speck"/>' +
          '<feColorMatrix in="speck" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 3.2 -0.62" result="mask"/>' +
          '<feComposite in="rough" in2="mask" operator="in"/>' +
        '</filter>' +
        '<filter id="jk-rough-ink" x="-10%" y="-10%" width="120%" height="120%">' +
          '<feTurbulence type="turbulence" baseFrequency="0.042" numOctaves="2" seed="9" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter>' +
        '<filter id="jk-archival-duotone" color-interpolation-filters="sRGB">' +
          '<feColorMatrix type="saturate" values="0" result="gray"/>' +
          '<feComponentTransfer in="gray">' +
            '<feFuncR type="table" tableValues="0.05 0.16 0.62 0.94"/>' +
            '<feFuncG type="table" tableValues="0.07 0.18 0.50 0.86"/>' +
            '<feFuncB type="table" tableValues="0.09 0.19 0.24 0.68"/>' +
          '</feComponentTransfer>' +
        '</filter>' +
        '<filter id="jk-wire-shadow" x="-15%" y="-15%" width="130%" height="140%">' +
          '<feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#000000" flood-opacity="0.78"/>' +
        '</filter>' +
        '<filter id="jk-crimson-duotone" color-interpolation-filters="sRGB">' +
          '<feColorMatrix type="saturate" values="0" result="gray"/>' +
          '<feComponentTransfer in="gray">' +
            '<feFuncR type="table" tableValues="0.10 0.44 0.82 0.96"/>' +
            '<feFuncG type="table" tableValues="0.03 0.08 0.19 0.72"/>' +
            '<feFuncB type="table" tableValues="0.04 0.08 0.16 0.62"/>' +
          '</feComponentTransfer>' +
        '</filter>' +
        '<filter id="jk-noir-contrast" color-interpolation-filters="sRGB">' +
          '<feColorMatrix type="saturate" values="0" result="gray"/>' +
          '<feComponentTransfer in="gray">' +
            '<feFuncR type="linear" slope="1.38" intercept="-0.18"/>' +
            '<feFuncG type="linear" slope="1.38" intercept="-0.18"/>' +
            '<feFuncB type="linear" slope="1.38" intercept="-0.18"/>' +
          '</feComponentTransfer>' +
        '</filter>' +
        '<marker id="jk-arrow-amber" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
          '<path d="M 1 1.5 L 10.5 6 L 1 10.5 L 3.4 6 Z" fill="#E2A83B"/>' +
        '</marker>' +
        '<marker id="jk-arrow-red" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
          '<path d="M 1 1.5 L 10.5 6 L 1 10.5 L 3.4 6 Z" fill="#D94632"/>' +
        '</marker>';
      while (tpl.firstChild) defs.appendChild(tpl.firstChild);
    }
    ensureArchivalFilters();

    /* --- Motion blur berarah deterministik --- */
    let fc = 0;
    function makeBlur() {
      const id = 'skmb' + (fc++), NS = 'http://www.w3.org/2000/svg';
      const f = document.createElementNS(NS, 'filter');
      f.id = id;
      f.setAttribute('x', '-70%'); f.setAttribute('y', '-70%');
      f.setAttribute('width', '240%'); f.setAttribute('height', '240%');
      const g = document.createElementNS(NS, 'feGaussianBlur');
      g.setAttribute('stdDeviation', '0 0');
      f.appendChild(g);
      defs.appendChild(f);
      return { url: `url(#${id})`, node: g };
    }
    function blurTween(tlRef, targets, at, from, to, dur, { ease = 'power3.out', ax = 1, ay = 0.08 } = {}) {
      const b = makeBlur(), o = { v: from };
      tlRef.set(targets, { filter: b.url }, at);
      tlRef.to(o, {
        v: to, duration: dur, ease,
        onUpdate() { b.node.setAttribute('stdDeviation', `${(o.v * ax).toFixed(2)} ${(o.v * ay).toFixed(2)}`); }
      }, at);
      tlRef.set(targets, { filter: 'none' }, at + dur);
    }

    /* --- Pecah kata pada semua .line --- */
    $$('.line').forEach(el => {
      const out = [];
      el.childNodes.forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/\s+/).filter(Boolean).forEach(w => {
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = w; out.push(s);
          });
        } else if (n.nodeType === 1) {
          const s = document.createElement('span');
          s.className = 'w'; s.appendChild(n.cloneNode(true)); out.push(s);
        }
      });
      el.textContent = '';
      out.forEach(s => el.appendChild(s));
    });

    const tl = gsap.timeline({ paused: true });

    /* --- Rig Kamera #world & Paralaks 2.5D Deterministik --- */
    const C = { x: W / 2, y: H / 2, z: 1 };
    const parallaxes = [];
    const whipBlurs = [];
    let whipFilter = null;
    function applyCam() {
      rig.style.transform = `translate(${W / 2 - C.x * C.z}px,${H / 2 - C.y * C.z}px) scale(${C.z})`;
      for (let i = 0; i < parallaxes.length; i++) {
        const p = parallaxes[i];
        const px = (C.x - p.anchorX) * p.dx;
        const py = (C.y - p.anchorY) * p.dy;
        p.el.style.translate = `${px.toFixed(2)}px ${py.toFixed(2)}px`;
      }
    }
    function addWhipBlur(at, dur, peak, dir) {
      if (peak <= 0) return;
      if (!whipFilter) whipFilter = makeBlur();
      whipBlurs.push({ a: at, b: at + dur, peak, ax: dir.ax, ay: dir.ay });
    }
    if (rig) rig.style.filter = 'none';
    const cam = {
      state: C,
      apply: applyCam,
      look: (at, x, y, z, dur = 1.0, ease = 'sine.inOut') =>
        tl.to(C, { x, y, z, duration: dur, ease, onUpdate: applyCam }, at),
      home: (at, x = W / 2, y = H / 2, dur = 0.9) =>
        tl.to(C, { x, y, z: 1, duration: dur, ease: 'power2.inOut', onUpdate: applyCam }, at),
      into: (cutAt, x, y, z, dur = 0.8) =>
        tl.to(C, { x, y, z, duration: dur, ease: 'power2.in', onUpdate: applyCam }, cutAt - dur),
      whip: (cutAt, x, y, z = 1, dur = 0.50, { blur = 22, axis = 'x' } = {}) => {
        const start = Math.max(0, cutAt - dur * 0.55);
        tl.to(C, { x, y, z, duration: dur, ease: 'power4.inOut', onUpdate: applyCam }, start);
        addWhipBlur(start, dur, blur, axis === 'y' ? VERT : HORZ);
      },
      settle: (cutAt, x, y, z, dur = 0.85) =>
        tl.to(C, { x, y, z: z * 0.93, duration: dur, ease: 'power3.out', onUpdate: applyCam }, cutAt),
      breath: (a, b, z) =>
        tl.to(C, { z, duration: Math.max(0.1, b - a), ease: 'sine.inOut', onUpdate: applyCam }, a),
      /* Hard cut ala Short: pindah instan tanpa tween */
      cut: (at, x, y, z) =>
        tl.set(C, { x, y, z, onUpdate: applyCam }, at),
      /* Punch-in cepat ke detail */
      punch: (at, x, y, z, dur = 0.22) =>
        tl.to(C, { x, y, z, duration: dur, ease: 'expo.out', onUpdate: applyCam }, at)
    };

    /* --- Primitif Gerak Dasar --- */
    const words = el => $$('.w', el);
    function say(sel, at, { dur = 0.44, st = 0.065, hlDelay = 0.12, hlGap = 0.28 } = {}) {
      const el = $(sel), ws = words(el);
      tl.set(el, { opacity: 1 }, at);
      tl.fromTo(ws,
        { opacity: 0, yPercent: 56, scaleY: 1.24 },
        { opacity: 1, yPercent: 0, scaleY: 1, duration: dur, ease: 'power4.out', stagger: st, immediateRender: false },
        at
      );
      blurTween(tl, el, at, 20, 0, dur + st * ws.length, VERT);
      $$('.hl i', el).forEach((h, i) => {
        tl.fromTo(h, { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'power3.out', immediateRender: false }, at + st * ws.length + hlDelay + i * hlGap);
      });
    }
    function unsay(sel, at, { dur = 0.28 } = {}) {
      const el = $(sel), ws = words(el);
      tl.to(ws, { opacity: 0, yPercent: -48, duration: dur, ease: 'power2.in', stagger: 0.018 }, at);
      blurTween(tl, el, at, 0, 26, dur + 0.08, { ease: 'power2.in', ...VERT });
      tl.set(el, { opacity: 0 }, at + dur + 0.12);
    }
    function fly(sel, at, { from = { x: 0, y: 55, rotate: 0, scale: 1.04 }, dur = 0.72, ease = 'power4.out', floatAmp = 10, floatEnd = null } = {}) {
      const el = $(sel);
      tl.fromTo(el, { opacity: 0, ...from }, { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, duration: dur, ease, immediateRender: false }, at);
      blurTween(tl, el, at, 26, 0, dur * 0.65, Math.abs(from.x || 0) > Math.abs(from.y || 0) ? HORZ : VERT);
      if (floatAmp > 0) {
        const span = floatEnd ? Math.max(1.2, floatEnd - (at + dur)) : 6.0;
        const cyc = 1.55 + ((at * 3.7) % 0.35);
        const reps = Math.max(1, Math.floor(span / cyc));
        tl.to(el, { y: -floatAmp, rotate: ((at * 11) % 2 > 1 ? 1.0 : -1.0), duration: cyc, ease: 'sine.inOut', yoyo: true, repeat: reps }, at + dur);
      }
    }
    function draw(sel, at, dur = 0.55) {
      const p = $(sel);
      if (!p) return;
      tl.set(p, { opacity: 0 }, 0);
      tl.set(p, { opacity: 1 }, at);
      const o = { v: 0 };
      tl.to(o, {
        v: 1, duration: dur, ease: 'power2.inOut',
        onUpdate() { p.style.clipPath = `inset(-200px ${(1 - o.v) * 100}% -200px -200px)`; }
      }, at);
    }

    let dmCount = 0;
    function drawPath(sel, at, { dur = 0.75, ease = 'power2.inOut', headSel = null, hideHeadBefore = true } = {}) {
      const p = typeof sel === 'string' ? $(sel) : sel;
      if (!p || typeof p.getTotalLength !== 'function') {
        draw(sel, at, dur);
        return;
      }
      const len = Math.max(1, p.getTotalLength());
      const headEl = headSel ? (typeof headSel === 'string' ? $(headSel) : headSel) : null;
      const origDash = p.getAttribute('stroke-dasharray');
      let strokeTarget = p;

      if (origDash && p.ownerSVGElement) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = p.ownerSVGElement;
        let localDefs = $('defs', svg);
        if (!localDefs) {
          localDefs = document.createElementNS(NS, 'defs');
          svg.insertBefore(localDefs, svg.firstChild);
        }
        const mid = 'jkdm' + (dmCount++);
        const m = document.createElementNS(NS, 'mask');
        m.setAttribute('id', mid);
        m.setAttribute('maskUnits', 'userSpaceOnUse');
        const mp = document.createElementNS(NS, 'path');
        mp.setAttribute('d', p.getAttribute('d') || '');
        mp.setAttribute('fill', 'none');
        mp.setAttribute('stroke', '#ffffff');
        const sw = parseFloat(p.getAttribute('stroke-width') || '8') || 8;
        mp.setAttribute('stroke-width', String(sw + 10));
        mp.setAttribute('stroke-linecap', 'round');
        m.appendChild(mp);
        localDefs.appendChild(m);
        p.setAttribute('mask', `url(#${mid})`);
        strokeTarget = mp;
      }

      strokeTarget.style.strokeDasharray = `${len.toFixed(2)}`;

      function renderPath(v) {
        const clamped = Math.max(0, Math.min(1, v));
        strokeTarget.style.strokeDashoffset = `${(len * (1 - clamped)).toFixed(2)}`;
        p.style.opacity = clamped > 0.002 ? '1' : '0';
        if (headEl) {
          const dist = len * Math.max(0.001, clamped);
          const pt = p.getPointAtLength(dist);
          const prev = p.getPointAtLength(Math.max(0, dist - 3));
          const ang = Math.atan2(pt.y - prev.y, pt.x - prev.x) * (180 / Math.PI);
          headEl.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          headEl.setAttribute('opacity', (hideHeadBefore && clamped <= 0.015) ? '0' : '1');
        }
      }

      renderPath(0);
      const o = { v: 0 };
      tl.fromTo(o, { v: 0 }, {
        v: 1, duration: dur, ease, immediateRender: false,
        onUpdate() { renderPath(o.v); }
      }, at);
    }
    // sel: string selector (elemen pertama), Element, atau array/NodeList keduanya (semua elemen)
    const pick = sel => (Array.isArray(sel) || sel instanceof NodeList)
      ? [...sel].map(x => (typeof x === 'string' ? $(x) : x)).filter(Boolean)
      : (typeof sel === 'string' ? $(sel) : sel);
    const label = (sel, at, dur = 0.36) =>
      tl.fromTo(pick(sel), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: dur, ease: 'power3.out', immediateRender: false }, at);
    const unlabel = (sel, at) => tl.to(pick(sel), { opacity: 0, duration: 0.24 }, at);
    function bleed(sel, at, { dur = 0.65, fromScale = 1.07, toScale = 1.0, opacity = 1, ease = 'power2.out' } = {}) {
      const el = typeof sel === 'string' ? $(sel) : sel;
      if (!el) return;
      tl.set(el, { opacity: 0, scale: fromScale }, 0);
      tl.fromTo(
        el,
        { opacity: 0, scale: fromScale },
        { opacity, scale: toScale, duration: dur, ease, immediateRender: false },
        Math.max(0, at)
      );
    }

    /* --- Efek Deterministik per Frame (Shakes, Pulses, Flashes, Clips, Grain, Subtitles) --- */
    const shakes = [];
    const pulses = [];
    const flashes = [];
    const clips = [];
    const timecodeClips = [];
    let flashEl = $('#spliceFlash');
    function ensureFlashEl() {
      if (flashEl) return flashEl;
      flashEl = document.createElement('div');
      flashEl.id = 'spliceFlash';
      flashEl.className = 'splice-flash';
      flashEl.setAttribute('aria-hidden', 'true');
      stage.appendChild(flashEl);
      return flashEl;
    }
    function parallax(sel, { dx = 0.14, dy = 0.06, anchor = null } = {}) {
      const el = typeof sel === 'string' ? $(sel) : sel;
      if (!el) return null;
      const host = anchor ? null : el.closest('.ly');
      const ref = anchor || (host ? slotOf(host) : { x: W / 2, y: H / 2 });
      const entry = { el, dx: Number(dx), dy: Number(dy), anchorX: Number(ref.x), anchorY: Number(ref.y) };
      parallaxes.push(entry);
      return entry;
    }
    function spliceFlash(at, { dur = 0.34, tone = 'amber' } = {}) {
      ensureFlashEl();
      flashes.push({ a: Number(at), b: Number(at) + Math.max(0.08, Number(dur)), tone });
    }
    function splitAround(leftSel, rightSel, at, { dist = 90, dur = 0.55, ease = 'power4.out' } = {}) {
      const L = leftSel ? (typeof leftSel === 'string' ? $(leftSel) : leftSel) : null;
      const R = rightSel ? (typeof rightSel === 'string' ? $(rightSel) : rightSel) : null;
      if (L) {
        tl.set(L, { opacity: 0, x: dist }, 0);
        tl.fromTo(L, { opacity: 0, x: dist }, { opacity: 1, x: 0, duration: dur, ease, immediateRender: false }, at);
        blurTween(tl, L, at, 18, 0, dur * 0.60, HORZ);
      }
      if (R) {
        tl.set(R, { opacity: 0, x: -dist }, 0);
        tl.fromTo(R, { opacity: 0, x: -dist }, { opacity: 1, x: 0, duration: dur, ease, immediateRender: false }, at);
        blurTween(tl, R, at, 18, 0, dur * 0.60, HORZ);
      }
    }
    function clusterPop(sels, at, { st = 0.09, dur = 0.40, scaleFrom = 0.72, yFrom = 26 } = {}) {
      const els = Array.isArray(sels)
        ? sels.map(s => (typeof s === 'string' ? $(s) : s)).filter(Boolean)
        : (typeof sels === 'string' ? $$(sels) : []);
      if (!els.length) return;
      tl.set(els, { opacity: 0, scale: scaleFrom, y: yFrom }, 0);
      tl.fromTo(els,
        { opacity: 0, scale: scaleFrom, y: yFrom },
        { opacity: 1, scale: 1, y: 0, duration: dur, stagger: st, ease: 'back.out(1.7)', immediateRender: false },
        at
      );
    }
    function formatTc(sec, fps = 30) {
      const safe = Math.max(0, Number(sec || 0));
      const totalFrames = Math.floor(safe * fps + 1e-6);
      const ff = totalFrames % fps;
      const totalSec = Math.floor(totalFrames / fps);
      const ss = totalSec % 60;
      const mm = Math.floor(totalSec / 60) % 60;
      return `TC ${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
    }
    function slotOf(sel) {
      const el = typeof sel === 'string' ? $(sel) : sel;
      if (!el) return { x: W / 2, y: H / 2, left: 0, top: 0, w: W, h: H };
      const left = el.offsetLeft;
      const top = el.offsetTop;
      const w = el.offsetWidth || W;
      const h = el.offsetHeight || H;
      return { x: left + w / 2, y: top + h / 2, left, top, w, h };
    }
    function addShake(at, dur = 0.42, amp = 14) {
      shakes.push({ a: at, b: at + dur, amp });
    }

    /* --- Video Footage Layer Terikat Timeline (seperti footage di After Effects) --- */
    function clip(selOrEl, o = {}) {
      const el = typeof selOrEl === 'string' ? $(selOrEl) : selOrEl;
      if (!el) return null;
      const isMediaVideo = el.tagName === 'VIDEO' && Boolean(el.getAttribute('src') || el.currentSrc);
      if (el.tagName === 'VIDEO') {
        el.muted = true;
        el.playsInline = true;
        el.preload = 'auto';
        el.loop = false;
        try { el.pause(); } catch {}
      }
      const tcEl = o.tcSel ? (typeof o.tcSel === 'string' ? $(o.tcSel) : o.tcSel) : null;
      const c = {
        el,
        at: Number(o.at || 0),
        inT: Number(o.in || 0),
        out: o.out == null ? null : Number(o.out),
        rate: Number(o.rate || 1),
        hold: Boolean(o.hold),
        tcEl,
        fps: Number(o.fps || 30)
      };
      if (isMediaVideo) clips.push(c);
      if (tcEl) timecodeClips.push(c);
      return c;
    }
    function clipTime(c, t) {
      const hasDur = c.el && c.el.tagName === 'VIDEO' && isFinite(c.el.duration) && c.el.duration > 0;
      const end = c.out != null ? c.out : (hasDur ? c.el.duration : 1e9);
      const lt = (t - c.at) * c.rate;
      if (lt < 0) return null;
      let vt = c.inT + lt;
      if (vt > end - 1 / 120) {
        if (!c.hold) return null;
        vt = Math.max(c.inT, end - 1 / 60);
      }
      return vt;
    }
    function syncClips(t, playing) {
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i], v = c.el, vt = clipTime(c, t);
        if (vt === null) { if (!v.paused) v.pause(); continue; }
        if (playing) {
          if (v.playbackRate !== c.rate) v.playbackRate = c.rate;
          if (v.paused) v.play().catch(() => {});
          if (Math.abs(v.currentTime - vt) > 0.2) v.currentTime = vt;
        } else {
          if (!v.paused) v.pause();
          if (Math.abs(v.currentTime - vt) > 1 / 90) v.currentTime = vt;
        }
      }
    }
    function seekClips(t) {
      return Promise.all(clips.map(c => new Promise(res => {
        const v = c.el, vt = clipTime(c, t);
        try { v.pause(); } catch {}
        if (vt === null) return res();
        const fin = () => requestAnimationFrame(() => requestAnimationFrame(res));
        if (Math.abs(v.currentTime - vt) < 1 / 240 && v.readyState >= 2) return fin();
        const to = setTimeout(res, 4000);
        v.addEventListener('seeked', function h() {
          v.removeEventListener('seeked', h);
          clearTimeout(to);
          fin();
        });
        v.currentTime = vt;
      })));
    }

    /* --- Komponen Editorial Inti (Upgrade Engine) --- */
    function stampSlam(sel, at, { rot = -6, shakeAmp = 14, shakeDur = 0.42, tintSel = null } = {}) {
      tl.fromTo($(sel),
        { opacity: 0, scale: 2.5, rotate: rot - 7 },
        { opacity: 1, scale: 1, rotate: rot, duration: 0.28, ease: 'power4.out', immediateRender: false },
        at
      );
      if (shakeAmp > 0) addShake(at, shakeDur, shakeAmp);
      if (tintSel && $(tintSel)) {
        tl.fromTo($(tintSel), { opacity: 0 }, { opacity: 1, duration: 0.14, ease: 'power2.out' }, at);
        tl.to($(tintSel), { opacity: 0.22, duration: 0.85, ease: 'power2.out' }, at + 0.14);
      }
    }

    function docHighlight(sel, at, dur = 0.42) {
      const bar = $(`${sel} i`) || $(sel);
      tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: dur, ease: 'power3.out', immediateRender: false }, at);
    }

    function counter(sel, at, { from = 0, to = 100, dur = 1.0, prefix = '', suffix = '', decimals = 0, locale = 'id-ID', useGrouping = true } = {}) {
      const el = $(sel);
      const o = { v: from };
      const renderNum = () => {
        const val = decimals > 0 ? Number(o.v.toFixed(decimals)) : Math.round(o.v);
        el.textContent = `${prefix}${val.toLocaleString(locale, { useGrouping })}${suffix}`;
      };
      tl.set({}, { onComplete: renderNum }, 0);
      tl.to(o, { v: to, duration: dur, ease: 'power2.out', onUpdate: renderNum }, at);
    }

    function mapRoute(pathSel, pinSel, at, dur = 0.75, { pulseSel = null, headSel = null, cx = 0, cy = 0, start = null, end = null } = {}) {
      drawPath(pathSel, at, { dur, headSel });
      if (pinSel) {
        const pinOrigin = `${cx} ${cy}`;
        tl.fromTo($(pinSel),
          { opacity: 0, scale: 0.5, svgOrigin: pinOrigin },
          { opacity: 1, scale: 1, duration: 0.40, ease: 'back.out(1.9)', immediateRender: false },
          at + dur * 0.72
        );
      }
      if (pulseSel && $(pulseSel)) {
        pulses.push({ el: $(pulseSel), a: start ?? (at + dur * 0.7), b: end ?? DUR });
      }
    }

    function chartReveal(lineSel, areaClipRectSel, at, { dur = 0.95, ease = 'power2.inOut', clipMaxW = null, peakSel = null, peakAt = null } = {}) {
      drawPath(lineSel, at, { dur, ease });
      if (areaClipRectSel) {
        const rect = typeof areaClipRectSel === 'string' ? $(areaClipRectSel) : areaClipRectSel;
        if (rect) {
          const maxW = clipMaxW != null ? Number(clipMaxW) : Number(rect.getAttribute('data-w') || rect.getAttribute('width') || 1200);
          rect.setAttribute('width', '0.0');
          const o = { w: 0 };
          tl.fromTo(o, { w: 0 }, {
            w: maxW, duration: dur, ease, immediateRender: false,
            onUpdate() { rect.setAttribute('width', o.w.toFixed(1)); }
          }, at);
        }
      }
      if (peakSel) {
        const pk = typeof peakSel === 'string' ? $(peakSel) : peakSel;
        if (pk) {
          const pkT = peakAt ?? (at + dur * 0.72);
          tl.set(pk, { opacity: 0 }, 0);
          tl.fromTo(pk, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.42, ease: 'back.out(1.7)', immediateRender: false }, pkT);
        }
      }
    }

    function barGrow(sel, at, { pct = null, dur = 0.72, ease = 'power3.out', axis = 'x' } = {}) {
      const el = typeof sel === 'string' ? $(sel) : sel;
      if (!el) return;
      if (pct != null) {
        if (axis === 'y') el.style.height = `${pct}%`;
        else el.style.width = `${pct}%`;
      }
      const origin = axis === 'y' ? '50% 0%' : '0% 50%';
      const prop = axis === 'y' ? 'scaleY' : 'scaleX';
      tl.set(el, { [prop]: 0, transformOrigin: origin }, 0);
      tl.fromTo(el, { [prop]: 0, transformOrigin: origin }, { [prop]: 1, duration: dur, ease, immediateRender: false }, at);
    }

    function redactReveal(sel, at, { dur = 0.48, ease = 'power3.inOut' } = {}) {
      const host = typeof sel === 'string' ? $(sel) : sel;
      if (!host) return;
      const mask = $('i', host) || host;
      tl.set(mask, { scaleX: 1, transformOrigin: '100% 50%' }, 0);
      tl.fromTo(mask, { scaleX: 1, transformOrigin: '100% 50%' }, { scaleX: 0, duration: dur, ease, immediateRender: false }, at);
    }

    function reticleLock(sel, at, { dur = 0.50, scaleFrom = 1.65, rotFrom = -20, pulseSel = null, start = null, end = null } = {}) {
      const el = typeof sel === 'string' ? $(sel) : sel;
      if (!el) return;
      tl.set(el, { opacity: 0, scale: scaleFrom, rotate: rotFrom, transformOrigin: '50% 50%' }, 0);
      tl.fromTo(el, { opacity: 0, scale: scaleFrom, rotate: rotFrom, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, rotate: 0, duration: dur, ease: 'power4.out', immediateRender: false }, at);
      if (pulseSel && $(pulseSel)) {
        pulses.push({ el: $(pulseSel), a: start ?? (at + dur * 0.65), b: end ?? DUR });
      }
    }

    function gridPop(sel, at, { dur = 0.32, st = 0.045, dimOthersAt = null, activeSel = '.is-active', dimOpacity = 0.24 } = {}) {
      const host = typeof sel === 'string' ? $(sel) : sel;
      if (!host) return;
      const items = $$('.scale-unit', host);
      if (!items.length) return;
      tl.set(items, { opacity: 0, scale: 0.72 }, 0);
      tl.fromTo(items, { opacity: 0, scale: 0.72 }, { opacity: 1, scale: 1, duration: dur, stagger: st, ease: 'back.out(1.6)', immediateRender: false }, at);
      if (dimOthersAt != null) {
        const active = $$(activeSel, host);
        const others = items.filter(it => !active.includes(it));
        if (others.length) {
          tl.fromTo(others, { opacity: 1 }, { opacity: dimOpacity, duration: 0.36, ease: 'power2.out', immediateRender: false }, dimOthersAt);
        }
        if (active.length) {
          tl.fromTo(active, { scale: 1 }, { scale: 1.06, duration: 0.36, ease: 'back.out(1.8)', immediateRender: false }, dimOthersAt);
        }
      }
    }

    /* --- Primitif Short 9:16: Ken Burns, Mask Wipe, Word Slam --- */
    function kenBurns(sel, a, b, { from = { scale: 1.0, x: 0, y: 0 }, to = { scale: 1.12, x: 0, y: -30 } } = {}) {
      const el = $(sel);
      if (!el) return;
      tl.fromTo(el, { ...from }, { ...to, duration: Math.max(0.1, b - a), ease: 'none', immediateRender: false }, a);
    }
    const WIPE_FROM = {
      up: 'inset(100% 0 0 0)',
      down: 'inset(0 0 100% 0)',
      right: 'inset(0 100% 0 0)',
      left: 'inset(0 0 0 100%)'
    };
    function maskWipe(sel, at, { dir = 'up', dur = 0.5 } = {}) {
      const el = $(sel);
      if (!el) return;
      const start = WIPE_FROM[dir] || WIPE_FROM.up;
      tl.set(el, { clipPath: start, opacity: 0 }, 0);
      tl.set(el, { opacity: 1 }, at);
      tl.fromTo(el, { clipPath: start }, { clipPath: 'inset(0 0 0 0)', duration: dur, ease: 'power3.inOut', immediateRender: false }, at);
    }
    function wordSlam(sel, at, { scaleFrom = 2.4, dur = 0.32, shakeAmp = 6 } = {}) {
      const el = $(sel);
      if (!el) return;
      tl.set(el, { opacity: 0, scale: scaleFrom }, 0);
      tl.fromTo(el, { opacity: 0, scale: scaleFrom }, { opacity: 1, scale: 1, duration: dur, ease: 'expo.out', immediateRender: false }, at);
      if (shakeAmp > 0) addShake(at + dur * 0.6, 0.24, shakeAmp);
    }

    /* --- Subtitle HUD Deterministik (Editorial Bar & Karaoke Pop / Kinetic Word-Highlight) --- */
    const rawSegs = (opts.voAlign && Array.isArray(opts.voAlign.segments)) ? opts.voAlign.segments : [];
    const subMutes = Array.isArray(opts.subSuppress)
      ? opts.subSuppress.map(([a, b]) => ({ a: Number(a), b: Number(b) }))
      : [];
    function muteSub(a, b) {
      subMutes.push({ a: Number(a), b: Number(b) });
    }
    const isKaraoke = subMode === 'kinetic' || subMode === 'karaoke';
    const kineticChunks = [];
    if (isKaraoke) {
      rawSegs.forEach(seg => {
        const ws = expandSegmentWords(seg);
        chunkWords(ws, maxWords).forEach(ch => {
          kineticChunks.push({ a: ch.a, b: ch.b, words: ch.words, danger: Boolean(seg.danger || seg.red) });
        });
      });
    }
    let lastSubKey = '';

    // Kurva pop overshoot deterministik (0 -> 1.18 -> 1.09) agar mulus saat render frame-by-frame
    function karaokePopScale(elapsed) {
      const p = Math.max(0, Math.min(1, elapsed / 0.16));
      if (p < 0.45) {
        const k = p / 0.45;
        return 1 + 0.19 * Math.sin(k * Math.PI * 0.5);
      }
      const k = (p - 0.45) / 0.55;
      return 1.19 - 0.10 * (1 - Math.pow(1 - k, 2));
    }

    function renderSubtitle(gt) {
      if (!subEl || !rawSegs.length) return;
      const localT = gt - OFFSET;
      for (let i = 0; i < subMutes.length; i++) {
        if (localT >= subMutes[i].a && localT <= subMutes[i].b) {
          subEl.style.opacity = '0';
          return;
        }
      }
      if (isKaraoke) {
        let cur = null;
        for (let i = 0; i < kineticChunks.length; i++) {
          if (gt >= kineticChunks[i].a && gt <= kineticChunks[i].b) { cur = kineticChunks[i]; break; }
        }
        if (!cur) { subEl.style.opacity = '0'; return; }
        let activeIdx = 0;
        for (let i = 0; i < cur.words.length; i++) {
          if (gt >= cur.words[i].a) activeIdx = i;
        }
        const key = `${cur.a}:${activeIdx}`;
        if (key !== lastSubKey) {
          lastSubKey = key;
          subEl.innerHTML = cur.words.map((item, idx) => {
            let cls = 'kw';
            if (idx < activeIdx) cls += ' past';
            else if (idx === activeIdx) cls += cur.danger ? ' on danger' : ' on';
            return `<span class="${cls}" data-i="${idx}">${item.w}</span>`;
          }).join(' ');
        }
        // Terapkan skala karaoke pop & lift deterministik ke kata yang sedang aktif
        const activeSpan = subEl.querySelector('.kw.on');
        if (activeSpan) {
          const dt = Math.max(0, gt - cur.words[activeIdx].a);
          const sc = karaokePopScale(dt);
          const lift = -5 * Math.min(1, dt / 0.08);
          activeSpan.style.transform = `translateY(${lift.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        }
        const fin = Math.min(1, (gt - cur.a) / 0.10);
        const fout = Math.min(1, (cur.b - gt) / 0.10);
        subEl.style.opacity = Math.max(0, Math.min(fin, fout)).toFixed(3);
        subEl.style.transform = `translateY(${((1 - fin) * 10).toFixed(1)}px) scale(${(0.94 + 0.06 * fin).toFixed(3)})`;
      } else {
        let cur = null;
        for (let i = 0; i < rawSegs.length; i++) {
          if (gt >= rawSegs[i].a && gt <= rawSegs[i].b) { cur = rawSegs[i]; break; }
        }
        if (!cur) { subEl.style.opacity = '0'; return; }
        if (cur.t !== lastSubKey) {
          lastSubKey = cur.t;
          subEl.textContent = cur.t;
          subEl.style.color = (cur.danger || cur.red) ? '#FF6B57' : 'var(--ink)';
        }
        const fin = Math.min(1, (gt - cur.a) / 0.14);
        const fout = Math.min(1, (cur.b - gt) / 0.14);
        subEl.style.opacity = Math.max(0, Math.min(fin, fout)).toFixed(3);
        subEl.style.transform = `translateY(${((1 - fin) * 10).toFixed(1)}px)`;
      }
    }

    function applyTimeFX(t) {
      const gt = t + OFFSET;
      if (grainEl) {
        const k = Math.floor(gt * 12);
        grainEl.style.transform = `translate(${(k * 37 % 60) - 30}px,${(k * 61 % 60) - 30}px)`;
      }
      if (shakeEl) {
        let sx = 0, sy = 0;
        for (let i = 0; i < shakes.length; i++) {
          const s = shakes[i];
          if (t >= s.a && t <= s.b) {
            const dt = t - s.a;
            const damp = Math.exp(-dt * 9.5);
            sx += Math.sin(dt * 92) * s.amp * damp;
            sy += Math.cos(dt * 78) * (s.amp * 0.72) * damp;
          }
        }
        shakeEl.style.transform = (sx || sy) ? `translate(${sx.toFixed(2)}px,${sy.toFixed(2)}px)` : 'none';
      }
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        if (t >= p.a && t <= p.b) {
          const phase = ((t - p.a) * 1.15) % 1;
          p.el.setAttribute('r', (16 + phase * 42).toFixed(1));
          p.el.setAttribute('opacity', ((1 - phase) * 0.85).toFixed(2));
        }
      }
      for (let i = 0; i < timecodeClips.length; i++) {
        const c = timecodeClips[i];
        const vt = clipTime(c, t);
        c.tcEl.textContent = formatTc(vt === null ? c.inT : vt, c.fps);
      }
      if (flashEl) {
        let best = 0, tone = 'amber';
        for (let i = 0; i < flashes.length; i++) {
          const f = flashes[i];
          if (t >= f.a && t <= f.b) {
            const p = (t - f.a) / Math.max(1e-4, f.b - f.a);
            const val = p < 0.28 ? (p / 0.28) : Math.pow(Math.max(0, 1 - (p - 0.28) / 0.72), 2);
            if (val > best) { best = val; tone = f.tone; }
          }
        }
        if (best > 0.002) {
          flashEl.dataset.tone = tone;
          flashEl.style.opacity = (best * 0.78).toFixed(3);
          flashEl.style.transform = `scaleY(${(1 + (1 - best) * 0.08).toFixed(3)})`;
        } else {
          delete flashEl.dataset.tone;
          flashEl.style.opacity = '0';
          flashEl.style.transform = 'none';
        }
      }
      if (whipFilter && rig) {
        let bx = 0, by = 0;
        for (let i = 0; i < whipBlurs.length; i++) {
          const w = whipBlurs[i];
          if (t >= w.a && t <= w.b) {
            const p = (t - w.a) / Math.max(1e-4, w.b - w.a);
            const val = Math.sin(Math.PI * p) * w.peak;
            bx += val * w.ax;
            by += val * w.ay;
          }
        }
        if (bx > 0.05 || by > 0.05) {
          whipFilter.node.setAttribute('stdDeviation', `${bx.toFixed(2)} ${by.toFixed(2)}`);
          rig.style.filter = whipFilter.url;
        } else {
          rig.style.filter = 'none';
        }
      }
      renderSubtitle(gt);
    }

    /* --- Watermark Channel HUD (otomatis dari STUDIO_BRAND atau default Jejakala) --- */
    if (opts.watermark !== false) {
      const wmCfg = Object.assign(
        { name: 'JEJAKALA', logo: '', position: 'top-right', opacity: 0.58 },
        global.STUDIO_BRAND || {},
        (opts.watermark && typeof opts.watermark === 'object') ? opts.watermark : {}
      );
      if (wmCfg.name || wmCfg.logo) {
        const wm = document.createElement('div');
        wm.className = `wm-brand pos-${wmCfg.position || 'top-right'}`;
        wm.style.opacity = String(wmCfg.opacity ?? 0.58);
        if (wmCfg.logo) {
          const im = document.createElement('img');
          im.src = wmCfg.logo;
          im.alt = wmCfg.name || 'Logo channel';
          wm.appendChild(im);
        } else {
          const dot = document.createElement('span');
          dot.className = 'wm-dot';
          wm.appendChild(dot);
        }
        if (wmCfg.name) {
          const sp = document.createElement('span');
          sp.textContent = wmCfg.name;
          wm.appendChild(sp);
        }
        stage.appendChild(wm);
      }
    }

    /* --- Safe Zone Bottom Overlay (?safezone=1 untuk Visual Gate) --- */
    const q = new URLSearchParams(location.search);
    if (q.has('safezone') && safeBottom > 0) {
      const sz = document.createElement('div');
      sz.className = 'safezone-bottom';
      sz.style.height = `${safeBottom}px`;
      sz.textContent = `SAFE ZONE BAWAH (${safeBottom}px) · DILARANG ADA TEKS / SUBTITLE DI AREA INI`;
      stage.appendChild(sz);
    }

    /* --- Finalisasi Kontrol: Autoplay, Loop, ?debug=1, ?clean=1, window.OPENER --- */
    function finalize() {
      tl.to({}, { duration: 0.01 }, DUR);
      const vo = $('#vo');
      if (vo && opts.voSrc) vo.setAttribute('src', opts.voSrc);
      const hasVO = Boolean(vo && vo.getAttribute('src'));
      let audioOn = false;

      function start() {
        tl.play(0);
        if (hasVO) {
          vo.currentTime = OFFSET;
          vo.play().then(() => { audioOn = true; }).catch(() => {});
        }
      }
      tl.eventCallback('onComplete', () => start());

      /* Render awal frame 0: playhead baru sudah di 0, jadi seek(0) pertama tidak
         menggerakkan timeline dan tween berdurasi 0 di detik 0 (tl.set kamera hook)
         tidak pernah jalan. Maju sedikit lalu kembali agar frame 0 halaman baru sama
         dengan frame 0 setelah scrub, termasuk frame pertama render.mjs. */
      tl.pause(Math.min(DUR, 1 / 240), true);
      tl.pause(0, true);
      applyCam();

      gsap.ticker.add(() => {
        applyTimeFX(tl.time());
        if (clips.length) syncClips(tl.time(), !tl.paused());
        if (!audioOn || tl.paused() || !hasVO) return;
        const targetAudio = tl.time() + OFFSET;
        if (Math.abs(vo.currentTime - targetAudio) > 0.12 && targetAudio < (vo.duration || 1e9)) {
          vo.currentTime = targetAudio;
        }
      });

      global.OPENER = {
        W, H, DURATION: DUR, OFFSET, tl, ready: false,
        seek(t) {
          tl.pause(t, false);
          applyCam();
          applyTimeFX(t);
          if (clips.length) syncClips(t, false);
          if (gsap.ticker.tick) gsap.ticker.tick();
        },
        clipsReady() {
          return clips.every(c => c.el.readyState >= 2);
        },
        tempoEvents() {
          const ev = tl.getChildren(false, true, true).map(c => ({ t: c.startTime(), d: c.totalDuration() }));
          for (const c of clips) ev.push({ t: c.at, d: 0 });
          return ev;
        },
        seekFrame(t) {
          global.OPENER.seek(t);
          return clips.length ? seekClips(t) : Promise.resolve();
        },
        play: start
      };

      addEventListener('keydown', e => {
        if (/^[rR]$/.test(e.key)) start();
        if (e.code === 'Space') {
          e.preventDefault();
          if (tl.paused()) {
            tl.play();
            if (hasVO && audioOn) { vo.currentTime = Math.min(tl.time() + OFFSET, vo.duration || 1e9); vo.play().catch(() => {}); }
          } else {
            tl.pause();
            if (hasVO) vo.pause();
          }
        }
      });

      if (q.has('debug')) {
        const dbg = $('#dbg'), sc = $('#dScrub'), ck = $('#dClock');
        if (dbg) {
          dbg.style.display = 'flex';
          let drag = false;
          gsap.ticker.add(() => {
            if (!drag) sc.value = String((tl.time() / DUR) * 1000);
            ck.textContent = `${tl.time().toFixed(2)}s`;
            $('#dPlay').textContent = tl.paused() ? 'Play' : 'Pause';
          });
          sc.addEventListener('pointerdown', () => { drag = true; tl.pause(); if (hasVO) vo.pause(); });
          addEventListener('pointerup', () => { drag = false; });
          sc.addEventListener('input', () => {
            const t = (sc.value / 1000) * DUR;
            global.OPENER.seek(t);
            if (hasVO) vo.currentTime = Math.min(t + OFFSET, vo.duration || 1e9);
          });
          $('#dPlay').onclick = () => {
            if (tl.paused()) {
              tl.play();
              if (hasVO) { vo.currentTime = Math.min(tl.time() + OFFSET, vo.duration || 1e9); vo.play().then(() => { audioOn = true; }).catch(() => {}); }
            } else {
              tl.pause();
              if (hasVO) vo.pause();
            }
          };
        }
      }

      document.fonts.ready.then(() => {
        applyCam();
        applyTimeFX(0);
        global.OPENER.ready = true;
        if (q.has('clean')) return;
        if (!hasVO) { start(); return; }
        vo.currentTime = OFFSET;
        vo.play().then(() => {
          audioOn = true;
          tl.play(0);
        }).catch(() => {
          const go = () => {
            removeEventListener('pointerdown', go);
            removeEventListener('keydown', go);
            start();
          };
          addEventListener('pointerdown', go);
          addEventListener('keydown', go);
        });
      });
    }

    return {
      W, H, DUR, OFFSET, tl, cam, slotOf, parallax,
      blurTween, VERT, HORZ,
      fly, bleed, say, unsay, draw, drawPath, label, unlabel,
      splitAround, clusterPop, spliceFlash, muteSub,
      addShake, stampSlam, docHighlight, counter, mapRoute, chartReveal, clip,
      barGrow, redactReveal, reticleLock, gridPop,
      kenBurns, maskWipe, wordSlam,
      finalize
    };
  }

  global.StudioKit = { createStage };
})(window);

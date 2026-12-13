/* =========================================================================
   Aturan Lint Beat Sheet (lint-beats-rules.mjs)
   Memeriksa rencana adegan beats.json sebelum HTML ditulis.
   - Short 9:16 (format '9x16'): hanya aturan 3b yang sudah ada: field shots,
     jarak shot 2,5 dtk (10 dtk pertama) / 4 dtk, headline 1-3 kata.
   - Long 16:9 (format lain): adegan maks 15 dtk, field shots, jarak shot
     3,5 dtk (20 dtk pertama bab 1) / 6 dtk, B-roll clip-* atau c-clip tiap jendela 90 dtk
     (episode > 180 dtk, kecuali noBroll berisi alasan), headline maks 6 kata
     dan tidak menggemakan VO adegannya.
   ========================================================================= */

const r2 = n => Math.round(n * 100) / 100;
const words = s => String(s || '').trim().split(/\s+/).filter(Boolean);
const norm = s => ` ${String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()} `;

const LONG = { sceneMax: 15, hookEnd: 20, hookMax: 3.5, bodyMax: 6, headlineMax: 6, brollWindow: 90, brollMinTotal: 180, echoMinWords: 4 };
const SHORT = { hookEnd: 10, hookMax: 2.5, bodyMax: 4, headlineMax: 3 };

/* Waktu episode tiap adegan. Long multi-bab boleh menulis waktu lokal per bab
   (tiap bab mulai dari 0): bab yang dimulai dekat 0 setelah bab sebelumnya
   digeser sebesar akhir bab sebelumnya. Waktu absolut (termasuk tumpang-tindih
   kecil di batas bab) tidak digeser. */
const LOCAL_START_MAX = 1;
function episodeTimes(scenes) {
  const groups = [];
  for (const sc of scenes) {
    const key = sc.chapter || '';
    let g = groups.at(-1);
    if (!g || g.key !== key) groups.push(g = { key, scenes: [] });
    g.scenes.push(sc);
  }
  const out = new Map();
  let running = 0;
  for (const g of groups) {
    const minStart = Math.min(...g.scenes.map(s => Number(s.start) || 0));
    const off = running > LOCAL_START_MAX && minStart < LOCAL_START_MAX ? running : 0;
    for (const s of g.scenes) out.set(s, { start: (Number(s.start) || 0) + off, end: (Number(s.end) || 0) + off });
    running = Math.max(running, ...g.scenes.map(s => (Number(s.end) || 0) + off));
  }
  return { times: out, total: running };
}

/* Format dari beats.format; bila kosong pakai hint (mis. dari folder short/ di CLI),
   lalu layout v-* sebagai tanda Short. Tanpa tanda apa pun dianggap Long. */
function resolveFormat(beats, scenes, hint) {
  if (beats?.format) return beats.format;
  if (hint) return hint;
  return scenes.some(s => String(s.layout || '').startsWith('v-')) ? '9x16' : '16x9';
}

export function lintBeats(beats, { format: formatHint = null } = {}) {
  const issues = [];
  const scenes = Array.isArray(beats?.scenes) ? beats.scenes : [];
  const isShort = resolveFormat(beats, scenes, formatHint) === '9x16';
  const R = isShort ? SHORT : LONG;
  const add = (rule, scene, match) => issues.push({ rule, scene, match });

  for (const sc of scenes) {
    const start = Number(sc.start) || 0;
    const end = Number(sc.end) || 0;

    if (!isShort && end - start > LONG.sceneMax) add('scene-length', sc.id, `${r2(end - start)} dtk (maks ${LONG.sceneMax})`);

    if (!Array.isArray(sc.shots)) {
      add('shots-missing', sc.id, 'adegan tanpa array shots');
    } else {
      const firstChapter = !sc.chapter || sc.chapter === 'ch01';
      const pts = [start, ...sc.shots.filter(s => s && s.type !== 'kenburns').map(s => Number(s.at)).filter(Number.isFinite), end]
        .filter(t => t >= start && t <= end).sort((a, b) => a - b);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const gap = r2(pts[i + 1] - a);
        const inHook = isShort ? a < R.hookEnd : (firstChapter && a < R.hookEnd);
        const limit = inHook ? R.hookMax : R.bodyMax;
        if (gap > limit) add('shot-gap', sc.id, `${r2(a)}-${r2(pts[i + 1])} = ${gap} dtk (maks ${limit})`);
      }
    }

    if (sc.headline) {
      const n = words(sc.headline).length;
      if (n > R.headlineMax) add('headline-length', sc.id, `"${sc.headline}" ${n} kata (maks ${R.headlineMax})`);
      if (!isShort && n >= LONG.echoMinWords && norm(sc.vo).includes(norm(sc.headline))) {
        add('headline-echo', sc.id, `"${sc.headline}" mengulang VO adegan; satu kalimat hidup di satu tempat`);
      }
    }
  }

  if (!isShort && !(typeof beats?.noBroll === 'string' && beats.noBroll.trim())) {
    const { times, total } = episodeTimes(scenes);
    if (total > LONG.brollMinTotal) {
      const clips = scenes.filter(s => /^(clip-|c-clip$)/.test(String(s.layout || ''))).map(s => times.get(s));
      const W = LONG.brollWindow;
      for (let a = 0; a < total; a += W) {
        const b = Math.min(a + W, total);
        if (b - a < W / 2) break; // ekor < 45 dtk: B-roll tiap 45-90 dtk sudah terpenuhi jendela sebelumnya
        if (!clips.some(c => c.start < b && c.end > a)) add('broll-gap', null, `${r2(a)}-${r2(b)} dtk tanpa adegan clip-* / c-clip (B-roll tiap 45-90 dtk, atau isi "noBroll" dengan alasan)`);
      }
    }
  }

  return { ok: issues.length === 0, issues };
}

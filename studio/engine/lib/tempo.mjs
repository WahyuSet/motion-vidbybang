/* =========================================================================
   Tempo Gate (tempo.mjs)
   Mencari jeda statis di timeline: rentang tanpa event visual baru yang
   melebihi batas (hook vs isi). Tween panjang (napas kamera, float, Ken Burns)
   dihitung ambient dan tidak dianggap event baru.
   ========================================================================= */

const r2 = n => Math.round(n * 100) / 100;

export function findTempoGaps(events, dur, opts = {}) {
  const { hookEnd = 10, hookMax = 2.5, bodyMax = 4.0, ambientMin = 1.5 } = opts;
  const times = new Set([0]);
  for (const e of events) {
    if (!(e.d < ambientMin)) continue;
    if (e.t >= dur - 0.05 || e.t < 0) continue;
    times.add(Math.round(e.t / 0.05) * 0.05);
  }
  const pts = [...times].map(r2).sort((a, b) => a - b);
  pts.push(r2(dur));

  const violations = [];
  let maxGap = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const gap = r2(b - a);
    if (gap <= 0) continue;
    maxGap = Math.max(maxGap, gap);
    const limit = a < hookEnd ? hookMax : bodyMax;
    const isLast = i === pts.length - 2;
    const zone = isLast ? 'tail' : (a < hookEnd ? 'hook' : 'body');
    if (gap > limit) violations.push({ a, b, gap, zone });
  }
  return { ok: violations.length === 0, maxGap: r2(maxGap), violations };
}

/* Preset ambang. Short (default) sama dengan default findTempoGaps.
   Long: hook 20 dtk (3,5 dtk/framing), isi 6 dtk. Bab lanjutan (offset > 0)
   tidak punya hook di mode apa pun, jadi seluruhnya dinilai dengan batas isi. */
export function tempoOptions({ long = false, offset = 0 } = {}) {
  const o = long
    ? { hookEnd: 20, hookMax: 3.5, bodyMax: 6.0, ambientMin: 1.5 }
    : { hookEnd: 10, hookMax: 2.5, bodyMax: 4.0, ambientMin: 1.5 };
  if (offset > 0) o.hookEnd = 0;
  return o;
}

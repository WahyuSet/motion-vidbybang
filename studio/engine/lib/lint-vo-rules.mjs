/* =========================================================================
   Aturan Lint Naskah VO & Headline (lint-vo-rules.mjs)
   Menangkap pola yang lolos dari audit manual: pembuka klise, kata buku teks,
   pola penyangkalan AI, kalimat pendek beruntun ala telegram, dan em dash.
   ========================================================================= */

const BANNED_OPENERS = ['bayangin', 'bayangkan', 'tahukah', 'halo', 'di video'];
const BANNED_WORDS = [
  'namun', 'tetapi', 'melainkan', 'ataupun', 'tersebut', 'revolusioner',
  'luar biasa', 'sangat menarik', 'tak terbantahkan', 'di era modern'
];
const BANNED_PATTERNS = ['bukan sekadar', 'ini bukan berarti', 'bayangkan itu', 'pikirkan baik-baik'];
// Short 1 twist: 55-75 dtk (125-170 kata, toleransi 120-175). Short >= 2 twist: 80-110 dtk (175-240 kata).
const SHORT_WORDS = { 1: { min: 120, max: 175 }, 2: { min: 175, max: 240 } };
// Long 6-10 menit pada ~2,2 kata/dtk. Konten < 3 menit bukan Long, jadikan Short 9:16.
const LONG_WORDS = { min: 780, max: 1400 };
// Bab Long: 4-8 bab, maks 170 kata (~85 dtk pada tempo TTS ~2 kata/dtk) dan 90 dtk di chapters.json.
const LONG_CHAPTERS = { min: 4, max: 8, maxWords: 170, maxSec: 90 };
// Kata pembuka pengulangan ala telegram yang ditarget; subjek biasa (Ia, Kapal, Lalu) tidak dihitung
const ANAPHORA = new Set(['tanpa', 'bukan', 'tidak', 'tak', 'ada', 'semua', 'setiap', 'tiada', 'belum', 'hanya', 'cuma', 'satu', 'dari']);

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = phrase => new RegExp(`(?<![\\p{L}\\p{N}])${esc(phrase).replace(/ /g, '\\s+')}(?![\\p{L}\\p{N}])`, 'giu');
const lineAt = (text, idx) => text.slice(0, idx).split('\n').length;
const countWords = text => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []).length;

export function lintText(text, { kind = 'vo-long', twists = 1 } = {}) {
  const issues = [];
  const add = (rule, match, idx) => issues.push({ rule, match, line: lineAt(text, idx) });

  for (const m of text.matchAll(/—| -- /g)) add('em-dash', m[0], m.index);

  const firstStart = text.search(/\S/);
  if (firstStart >= 0) {
    const head = text.slice(firstStart, firstStart + 40).toLowerCase();
    for (const op of BANNED_OPENERS) {
      if (wordRe(op).test(head) && head.startsWith(op)) add('banned-opener', text.slice(firstStart, firstStart + op.length), firstStart);
    }
  }

  for (const w of BANNED_WORDS) {
    for (const m of text.matchAll(wordRe(w))) add('banned-word', m[0], m.index);
  }
  for (const p of BANNED_PATTERNS) {
    for (const m of text.matchAll(wordRe(p))) add('banned-pattern', m[0], m.index);
  }

  // Klausa pendek beruntun (<= 4 kata) yang diawali kata sama: "Tanpa X, tanpa Y" / "Tanpa X. Tanpa Y."
  const clauses = [];
  const re = /[^.,;!?\n]+/g;
  for (const m of text.matchAll(re)) {
    const body = m[0].trim();
    if (!body) continue;
    const ws = body.split(/\s+/);
    clauses.push({ first: ws[0].toLowerCase(), n: ws.length, idx: m.index + m[0].indexOf(body), body });
  }
  for (let i = 1; i < clauses.length; i++) {
    const a = clauses[i - 1];
    const b = clauses[i];
    if (a.n <= 4 && b.n <= 4 && a.first === b.first && ANAPHORA.has(a.first)) add('staccato', `${a.body} / ${b.body}`, a.idx);
  }

  if (kind === 'vo-short') {
    const n = countWords(text);
    const r = SHORT_WORDS[twists >= 2 ? 2 : 1];
    if (n < r.min || n > r.max) add('word-count', `${n} kata (target ${r.min}-${r.max}${twists >= 2 ? ', mode >= 2 twist' : ', 1 twist; pakai --twist2 bila naskah punya >= 2 twist'})`, 0);
  }

  if (kind === 'vo-long') {
    const n = countWords(text);
    if (n < LONG_WORDS.min || n > LONG_WORDS.max) add('word-count', `${n} kata (target Long ${LONG_WORDS.min}-${LONG_WORDS.max}, 6-10 menit; konten < 3 menit jadikan Short 9:16)`, 0);
  }

  return { ok: issues.length === 0, issues };
}

// Baris perencanaan di vo-script.md yang tidak dibacakan VO.
const PLAN_LINE = /^\s*(pertanyaan bab|penarik)\s*:/i;

/* Cek bab Long di vo-script.md: bagian "## Versi Long" sampai heading "## " berikutnya,
   dipecah per "### ". Tag [JEDA ...] dan baris "Pertanyaan bab:" / "Penarik:" tidak dihitung. */
export function lintChapters(scriptMd) {
  const issues = [];
  const lines = scriptMd.split(/\r?\n/);
  const start = lines.findIndex(l => /^##\s+Versi Long\b/i.test(l));
  if (start < 0) return { ok: true, issues };
  const chapters = [];
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^##\s/.test(l)) break;
    const h = l.match(/^###\s+(.*)$/);
    if (h) { chapters.push({ title: h[1].trim(), line: i + 1, body: [] }); continue; }
    if (chapters.length && !PLAN_LINE.test(l)) chapters.at(-1).body.push(l);
  }
  if (chapters.length < LONG_CHAPTERS.min || chapters.length > LONG_CHAPTERS.max) {
    issues.push({ rule: 'chapter-count', match: `${chapters.length} bab (target ${LONG_CHAPTERS.min}-${LONG_CHAPTERS.max})`, line: start + 1 });
  }
  for (const c of chapters) {
    const n = countWords(c.body.join('\n').replace(/\[JEDA[^\]]*\]/gi, ' '));
    if (n > LONG_CHAPTERS.maxWords) issues.push({ rule: 'chapter-length', match: `${c.title}: ${n} kata (maks ${LONG_CHAPTERS.maxWords}, ~90 dtk)`, line: c.line });
  }
  return { ok: issues.length === 0, issues };
}

/* Cek chapters.json hasil align-vo.py: setiap bab maks 90 dtk. */
export function lintChapterDurations(data) {
  const issues = [];
  for (const c of data?.chapters || []) {
    if (Number(c.durationSec) > LONG_CHAPTERS.maxSec) issues.push({ rule: 'chapter-duration', match: `${c.id}: ${c.durationSec} dtk (maks ${LONG_CHAPTERS.maxSec})` });
  }
  return { ok: issues.length === 0, issues };
}

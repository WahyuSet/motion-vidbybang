import test from 'node:test';
import assert from 'node:assert/strict';
import { lintText, lintChapters, lintChapterDurations } from './lint-vo-rules.mjs';

const rules = r => r.issues.map(i => i.rule);
// Uji aturan frasa pada kalimat tunggal: abaikan word-count Long (780-1400 kata).
const phrase = r => r.issues.filter(i => i.rule !== 'word-count');
const words = n => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ') + '.';
const shortWithHook = (hookLen, totalLen) => words(hookLen) + ' ' + words(Math.max(1, totalLen - hookLen));

test('flags banned opener', () => {
  const r = lintText('Bayangin, ada tembok batu raksasa di Afrika.', { kind: 'vo-long' });
  assert.ok(rules(r).includes('banned-opener'));
});

test('flags namun and tetapi', () => {
  const r = lintText('Namun di Okinawa 1945 rasio hantamnya turun, tetapi Angin Dewa tetap gagal.', { kind: 'vo-long' });
  assert.equal(rules(r).filter(x => x === 'banned-word').length, 2);
});

test('matches whole words only', () => {
  const r = lintText('Nama yang disebut itu muncul di arsip kerajaan.', { kind: 'vo-long' });
  assert.equal(r.issues.some(i => i.match.toLowerCase() === 'tersebut'), false);
  assert.deepEqual(phrase(r), []);
});

test('flags bukan sekadar in headline', () => {
  const r = lintText('Bukan sekadar fanatisme', { kind: 'headline' });
  assert.ok(rules(r).includes('banned-pattern'));
});

test('flags staccato', () => {
  const r = lintText('Tanpa semen, tanpa alat modern, jejaknya tetap berdiri lima abad.', { kind: 'vo-long' });
  assert.ok(rules(r).includes('staccato'));
});

test('flags staccato across sentences', () => {
  const r = lintText('Tanpa buku. Tanpa tinta. Mereka mencatat semuanya dengan tali.', { kind: 'vo-long' });
  assert.ok(rules(r).includes('staccato'));
});

test('flags em dash', () => {
  const r = lintText('Kota itu — yang megah — runtuh.', { kind: 'vo-long' });
  assert.ok(rules(r).includes('em-dash'));
});

test('allows flowing sentence', () => {
  const r = lintText('Pejabat Spanyol memerintahkan pembakaran quipu karena takut catatan itu menyimpan ritual lama, sehingga banyak arsip hilang selamanya.', { kind: 'vo-long' });
  assert.deepEqual(phrase(r), []);
});

test('word-count for short (95-135 words)', () => {
  assert.ok(rules(lintText(shortWithHook(8, 90), { kind: 'vo-short' })).includes('word-count'));
  assert.equal(lintText(shortWithHook(8, 95), { kind: 'vo-short' }).ok, true);
  assert.equal(lintText(shortWithHook(10, 115), { kind: 'vo-short' }).ok, true);
  assert.equal(lintText(shortWithHook(12, 135), { kind: 'vo-short' }).ok, true);
  assert.ok(rules(lintText(shortWithHook(8, 140), { kind: 'vo-short' })).includes('word-count'));
});

test('staccato ignores ordinary short sentences', () => {
  for (const t of ['Ia lahir di Kediri. Ia wafat di Trowulan.', 'Kapal itu tenggelam. Kapal kedua selamat.', 'Lalu apa yang terjadi? Lalu siapa pelakunya?']) {
    assert.equal(rules(lintText(t, { kind: 'vo-long' })).includes('staccato'), false, t);
  }
});

test('hook-length flags short opener over 12 words and ignores thousands dot', () => {
  const longHook = 'Pulau di Maluku ini panjangnya cuma tiga kilometer dan demi pulau inilah Belanda rela melepas Manhattan. ' + words(100);
  assert.ok(rules(lintText(longHook, { kind: 'vo-short' })).includes('hook-length'));
  const crispHook = 'Kapal seberat 1.500 ton ini remuk dijepit es Antartika. ' + words(100);
  assert.equal(rules(lintText(crispHook, { kind: 'vo-short' })).includes('hook-length'), false);
  // Long Form dan headline tidak terkena aturan hook-length Short.
  assert.equal(rules(lintText(longHook, { kind: 'vo-long' })).includes('hook-length'), false);
  assert.equal(rules(lintText(words(15), { kind: 'headline' })).includes('hook-length'), false);
});

test('flags textbook pattern jawabannya ada pada', () => {
  const r = lintText('Jawabannya ada pada pala yang tumbuh di Banda.', { kind: 'vo-long' });
  assert.ok(rules(r).includes('banned-pattern'));
});

test('vo-long word range', () => {
  assert.ok(rules(lintText(words(700), { kind: 'vo-long' })).includes('word-count'));
  assert.equal(rules(lintText(words(1000), { kind: 'vo-long' })).includes('word-count'), false);
  assert.ok(rules(lintText(words(1500), { kind: 'vo-long' })).includes('word-count'));
});

test('headline kind has no word-count', () => {
  assert.equal(rules(lintText('Dunia tahu dari Swedia', { kind: 'headline' })).includes('word-count'), false);
});

const script = (chapters, tail = '') => [
  '# Naskah VO: Uji', '', '## Daftar Ejaan Resmi', 'Chernobyl', '', '## Versi Long (16:9)', '',
  ...chapters.map(([title, n], i) => `### Bab ${i + 1}: ${title} (~40 dtk)\n${words(n)}\n\n[JEDA BAB 1s]\n`),
  tail
].join('\n');

test('chapter-length flags long chapter', () => {
  const r = lintChapters(script([['Hook', 80], ['Uji', 100], ['Ledakan', 187], ['Penutup', 60]]));
  const hits = r.issues.filter(i => i.rule === 'chapter-length');
  assert.equal(hits.length, 1);
  assert.match(hits[0].match, /Ledakan/);
  assert.match(hits[0].match, /187/);
  assert.equal(r.ok, false);
});

test('chapter-count', () => {
  assert.ok(lintChapters(script([['A', 80], ['B', 80]])).issues.some(i => i.rule === 'chapter-count'));
  assert.ok(lintChapters(script(Array.from({ length: 9 }, (_, i) => [`B${i}`, 80]))).issues.some(i => i.rule === 'chapter-count'));
  assert.equal(lintChapters(script([['A', 80], ['B', 80], ['C', 80], ['D', 80]])).ok, true);
});

test('jeda tags are not words', () => {
  const r = lintChapters(script([['A', 170], ['B', 80], ['C', 80], ['D', 80]]));
  assert.equal(r.ok, true, JSON.stringify(r.issues));
});

test('planning lines are not words', () => {
  const md = script([['A', 80], ['B', 80], ['C', 80], ['D', 80]])
    .replace('### Bab 1: A (~40 dtk)\n', '### Bab 1: A (~40 dtk)\nPertanyaan bab: ' + words(60) + '\nPenarik: ' + words(60) + '\n');
  assert.equal(lintChapters(md).ok, true);
});

test('long section ends at next h2 heading', () => {
  const r = lintChapters(script([['A', 80], ['B', 80], ['C', 80], ['D', 120]], '## Versi Short (9:16)\n' + words(150) + '\n'));
  assert.equal(r.ok, true, JSON.stringify(r.issues));
  const r2 = lintChapters(script([['A', 80], ['B', 80], ['C', 80], ['D', 120]], '## Peta Visual Long\n' + words(150) + '\n'));
  assert.equal(r2.ok, true, JSON.stringify(r2.issues));
});

test('script without long section has no chapter issues', () => {
  assert.equal(lintChapters('# Naskah\n\n## Versi Short\n' + words(150)).ok, true);
});

test('chapter durations', () => {
  const r = lintChapterDurations({ chapters: [{ id: 'ch06', durationSec: 96.6 }, { id: 'ch01', durationSec: 40.4 }] });
  assert.equal(r.issues.length, 1);
  assert.equal(r.issues[0].rule, 'chapter-duration');
  assert.match(r.issues[0].match, /ch06/);
  assert.equal(lintChapterDurations({ chapters: [{ id: 'ch01', durationSec: 90 }] }).ok, true);
});

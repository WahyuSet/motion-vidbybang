import test from 'node:test';
import assert from 'node:assert/strict';
import { lintText } from './lint-vo-rules.mjs';

const rules = r => r.issues.map(i => i.rule);
const words = n => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ') + '.';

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
  assert.equal(r.ok, true);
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
  assert.deepEqual(r.issues, []);
  assert.equal(r.ok, true);
});

test('word-count for short', () => {
  assert.ok(rules(lintText(words(100), { kind: 'vo-short' })).includes('word-count'));
  assert.equal(rules(lintText(words(150), { kind: 'vo-short' })).includes('word-count'), false);
  assert.equal(rules(lintText(words(100), { kind: 'vo-long' })).includes('word-count'), false);
});

test('staccato ignores ordinary short sentences', () => {
  for (const t of ['Ia lahir di Kediri. Ia wafat di Trowulan.', 'Kapal itu tenggelam. Kapal kedua selamat.', 'Lalu apa yang terjadi? Lalu siapa pelakunya?']) {
    assert.equal(rules(lintText(t, { kind: 'vo-long' })).includes('staccato'), false, t);
  }
});

test('short default range is 120-175 words (1 twist)', () => {
  assert.ok(rules(lintText(words(185), { kind: 'vo-short' })).includes('word-count'));
  assert.equal(rules(lintText(words(170), { kind: 'vo-short' })).includes('word-count'), false);
});

test('twist2 mode allows 175-240 words', () => {
  assert.equal(rules(lintText(words(185), { kind: 'vo-short', twists: 2 })).includes('word-count'), false);
  assert.ok(rules(lintText(words(160), { kind: 'vo-short', twists: 2 })).includes('word-count'));
  assert.ok(rules(lintText(words(250), { kind: 'vo-short', twists: 2 })).includes('word-count'));
});

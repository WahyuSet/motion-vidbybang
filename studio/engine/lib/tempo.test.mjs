import test from 'node:test';
import assert from 'node:assert/strict';
import { findTempoGaps, tempoOptions } from './tempo.mjs';

test('passes dense timeline', () => {
  const ev = [0, 2, 4, 6, 8, 10, 13, 16, 19].map(t => ({ t, d: 0.5 }));
  assert.equal(findTempoGaps(ev, 20).ok, true);
});

test('flags hook gap over 2.5s', () => {
  const r = findTempoGaps([{ t: 0.2, d: .4 }, { t: 3.6, d: .5 }, { t: 8.1, d: .7 }, { t: 10, d: .4 }, { t: 13, d: .4 }], 14);
  assert.equal(r.ok, false);
  assert.deepEqual(r.violations.map(v => [v.a, v.b, v.zone]), [[0.2, 3.6, 'hook'], [3.6, 8.1, 'hook']]);
});

test('flags body gap over 4s', () => {
  const ev = [0, 2, 4, 6, 8, 10, 22.7, 28.9].map(t => ({ t, d: .5 }));
  const r = findTempoGaps(ev, 30);
  assert.deepEqual(r.violations.map(v => v.zone), ['body', 'body']);
  assert.equal(r.maxGap, 12.7);
});

test('ignores ambient tweens', () => {
  const r = findTempoGaps([{ t: 0, d: .5 }, { t: 1, d: 6 }, { t: 2, d: .5 }, { t: 2.5, d: 9.9 }, { t: 6, d: 0.01 }], 6);
  assert.equal(r.ok, false);
  assert.deepEqual(r.violations.map(v => [v.a, v.b, v.zone]), [[2, 6, 'tail']]);
});

test('counts clip starts (d=0)', () => {
  assert.equal(findTempoGaps([{ t: 0, d: .4 }, { t: 2.4, d: 0 }, { t: 4.8, d: .4 }], 5).ok, true);
});

test('flags tail gap', () => {
  const r = findTempoGaps([0, 2, 4].map(t => ({ t, d: .3 })), 9);
  assert.equal(r.violations.at(-1).zone, 'tail');
});

test('short preset matches current defaults', () => {
  assert.deepEqual(tempoOptions(), { hookEnd: 10, hookMax: 2.5, bodyMax: 4, ambientMin: 1.5 });
});

test('long preset', () => {
  assert.deepEqual(tempoOptions({ long: true }), { hookEnd: 20, hookMax: 3.5, bodyMax: 6, ambientMin: 1.5 });
});

test('long preset drops hook for later chapters', () => {
  const o = tempoOptions({ long: true, offset: 40.4 });
  assert.equal(o.hookEnd, 0);
  assert.equal(findTempoGaps([{ t: 0, d: .5 }, { t: 5.5, d: .5 }], 8, o).ok, true);
});

test('later chapters drop hook in short mode too', () => {
  assert.equal(tempoOptions({ offset: 12 }).hookEnd, 0);
});

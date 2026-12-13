import test from 'node:test';
import assert from 'node:assert/strict';
import { lintBeats } from './lint-beats-rules.mjs';

const rules = r => r.issues.map(i => i.rule);
const count = (r, rule) => r.issues.filter(i => i.rule === rule).length;
// Shot rapat tiap 2 dtk agar aturan lain tidak ikut menyala.
const dense = (start, end) => {
  const shots = [];
  for (let t = start; t < end; t += 2) shots.push({ at: Math.round(t * 100) / 100, type: 'cut' });
  return shots;
};
const scene = (id, start, end, extra = {}) => ({ id, chapter: 'ch02', start, end, vo: 'kalimat narasi biasa', headline: 'Kata kunci', shots: dense(start, end), ...extra });
const long = (scenes, extra = {}) => ({ format: '16x9', scenes, ...extra });
const short = (scenes, extra = {}) => ({ format: '9x16', scenes, ...extra });

test('flags scene longer than 15s in Long', () => {
  const r = lintBeats(long([scene('s1', 0, 12), scene('s2', 12, 28)]));
  assert.equal(count(r, 'scene-length'), 1);
  assert.equal(r.issues.find(i => i.rule === 'scene-length').scene, 's2');
  assert.equal(r.ok, false);
});

test('flags missing shots', () => {
  const r = lintBeats(long([scene('s1', 0, 10, { shots: undefined })]));
  assert.ok(rules(r).includes('shots-missing'));
  assert.ok(rules(lintBeats(short([scene('s1', 0, 6, { shots: undefined })]))).includes('shots-missing'));
});

test('flags shot gap over 6s in Long body', () => {
  const r = lintBeats(long([scene('s1', 30, 44, { shots: [{ at: 30, type: 'cut' }, { at: 32, type: 'fly' }, { at: 38.5, type: 'punch' }, { at: 42, type: 'cut' }] })]));
  assert.equal(count(r, 'shot-gap'), 1);
  assert.match(r.issues.find(i => i.rule === 'shot-gap').match, /32.*38\.5/);
  const ok = lintBeats(long([scene('s1', 30, 44, { shots: [{ at: 30, type: 'cut' }, { at: 35.5, type: 'fly' }, { at: 41, type: 'cut' }] })]));
  assert.equal(count(ok, 'shot-gap'), 0);
});

test('hook gap limit 3.5s in first chapter', () => {
  const hookShots = [{ at: 0, type: 'cut' }, { at: 4, type: 'punch' }, { at: 7, type: 'cut' }, { at: 10, type: 'fly' }];
  const r = lintBeats(long([scene('s1', 0, 12, { chapter: 'ch01', shots: hookShots })]));
  assert.equal(count(r, 'shot-gap'), 1);
  const noChapter = lintBeats(long([scene('s1', 0, 12, { chapter: undefined, shots: hookShots })]));
  assert.equal(count(noChapter, 'shot-gap'), 1);
  const later = lintBeats(long([scene('s1', 0, 12, { chapter: 'ch03', shots: hookShots })]));
  assert.equal(count(later, 'shot-gap'), 0);
});

test('short shot gaps 2.5s then 4s', () => {
  const r = lintBeats(short([scene('s1', 0, 6, { shots: [{ at: 0, type: 'cut' }, { at: 3, type: 'fly' }, { at: 5, type: 'cut' }] }),
    scene('s2', 12, 20, { shots: [{ at: 12, type: 'cut' }, { at: 15.5, type: 'fly' }, { at: 19.6, type: 'cut' }] })]));
  assert.deepEqual(r.issues.filter(i => i.rule === 'shot-gap').map(i => i.scene), ['s1', 's2']);
});

test('kenburns shots do not count', () => {
  const r = lintBeats(long([scene('s1', 30, 44, { shots: [{ at: 30, type: 'kenburns' }, { at: 31, type: 'fly' }, { at: 34, type: 'kenburns' }, { at: 38, type: 'cut' }, { at: 41, type: 'cut' }] })]));
  assert.equal(count(r, 'shot-gap'), 1);
});

test('flags episode without b-roll', () => {
  const scenes = [];
  for (let t = 0; t < 300; t += 12) scenes.push(scene(`s${t}`, t, t + 12));
  const r = lintBeats(long(scenes));
  assert.ok(count(r, 'broll-gap') >= 3, JSON.stringify(r.issues));
});

test('noBroll waiver', () => {
  const scenes = [];
  for (let t = 0; t < 300; t += 12) scenes.push(scene(`s${t}`, t, t + 12));
  assert.equal(count(lintBeats(long(scenes, { noBroll: 'tidak ada footage berlisensi' })), 'broll-gap'), 0);
  assert.ok(count(lintBeats(long(scenes, { noBroll: '  ' })), 'broll-gap') >= 3);
});

test('clip scenes every 90s satisfy b-roll', () => {
  const scenes = [];
  for (let t = 0; t < 300; t += 12) scenes.push(scene(`s${t}`, t, t + 12, (t / 12) % 6 === 3 ? { layout: 'clip-annotated' } : {}));
  assert.equal(count(lintBeats(long(scenes)), 'broll-gap'), 0);
});

test('c-clip scenes satisfy b-roll', () => {
  const scenes = [];
  for (let t = 0; t < 300; t += 12) scenes.push(scene(`s${t}`, t, t + 12, (t / 12) % 6 === 3 ? { layout: 'c-clip' } : {}));
  assert.equal(count(lintBeats(long(scenes)), 'broll-gap'), 0);
});

test('short episode under 180s has no b-roll rule', () => {
  const scenes = [];
  for (let t = 0; t < 170; t += 10) scenes.push(scene(`s${t}`, t, t + 10));
  assert.equal(count(lintBeats(long(scenes)), 'broll-gap'), 0);
});

test('chapter-local times add up for b-roll', () => {
  const scenes = [];
  for (const ch of ['ch01', 'ch02', 'ch03', 'ch04']) for (let t = 0; t < 72; t += 12) scenes.push(scene(`${ch}-${t}`, t, t + 12, { chapter: ch }));
  assert.ok(count(lintBeats(long(scenes)), 'broll-gap') >= 3);
});

test('flags long headline', () => {
  assert.ok(rules(lintBeats(long([scene('s1', 30, 40, { headline: 'Satu dua tiga empat lima enam tujuh' })]))).includes('headline-length'));
  assert.equal(rules(lintBeats(long([scene('s1', 30, 40, { headline: 'Satu dua tiga empat lima enam' })]))).includes('headline-length'), false);
  assert.ok(rules(lintBeats(short([scene('s1', 30, 34, { headline: 'Satu dua tiga empat' })]))).includes('headline-length'));
  assert.equal(rules(lintBeats(short([scene('s1', 30, 34, { headline: 'Satu dua tiga' })]))).includes('headline-length'), false);
});

test('flags headline echo', () => {
  const r = lintBeats(long([scene('s1', 30, 40, { headline: 'Dunia tahu ledakan ini dari negara lain', vo: 'Tapi dunia tahu ledakan ini dari negara lain, bukan dari Soviet.' })]));
  assert.ok(rules(r).includes('headline-echo'));
});

test('short keyword headline is not an echo', () => {
  const r = lintBeats(long([scene('s1', 30, 40, { headline: 'Tanpa semen', vo: 'Tembok ini berdiri tanpa semen selama lima abad.' })]));
  assert.equal(rules(r).includes('headline-echo'), false);
});

test('echo needs whole words', () => {
  const r = lintBeats(long([scene('s1', 30, 40, { headline: 'Kota itu tidak tahu', vo: 'Warga kota itu tidak tahunya juga.' })]));
  assert.equal(rules(r).includes('headline-echo'), false);
});

test('short beats get only short rules', () => {
  const r = lintBeats(short([scene('s1', 0, 20, { shots: dense(0, 20), headline: 'Pala' })]));
  assert.deepEqual(r.issues, []);
});

test('absolute times with small overlap at chapter boundary are not shifted', () => {
  const scenes = [];
  for (const [ch, a, b] of [['ch01', 0, 90], ['ch02', 89.5, 180], ['ch03', 179.5, 270], ['ch04', 269.5, 356]]) {
    for (let t = a; t < b - 1; t += 12) scenes.push(scene(`${ch}-${t}`, t, Math.min(t + 12, b), { chapter: ch }));
  }
  for (const s of scenes) if ([24, 113.5, 191.5, 293.5].includes(s.start)) s.layout = 'clip-annotated';
  const r = lintBeats(long(scenes));
  assert.equal(count(r, 'broll-gap'), 0, JSON.stringify(r.issues.filter(i => i.rule === 'broll-gap')));
});

test('beats without format but with v-* layouts use short rules', () => {
  const r = lintBeats({ scenes: [scene('s1', 0, 6, { layout: 'v-fullbleed', shots: [{ at: 0, type: 'cut' }, { at: 3, type: 'fly' }, { at: 5, type: 'cut' }] })] });
  assert.equal(count(r, 'shot-gap'), 1);
});

test('format hint applies when beats has no format', () => {
  const b = { scenes: [scene('s1', 0, 6, { shots: [{ at: 0, type: 'cut' }, { at: 3, type: 'fly' }, { at: 5, type: 'cut' }] })] };
  assert.equal(count(lintBeats(b, { format: '9x16' }), 'shot-gap'), 1);
  assert.equal(count(lintBeats({ ...b, format: '16x9' }, { format: '9x16' }), 'shot-gap'), 0);
});

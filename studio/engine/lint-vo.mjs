/* =========================================================================
   Lint Naskah VO & Headline (lint-vo.mjs)
     node studio/engine/lint-vo.mjs <file...>
   - vo-short-clean.txt -> kind vo-short (cek jumlah kata 120-175; dengan --twist2: 175-240)
   - vo-long-clean.txt / .txt lain -> kind vo-long (cek jumlah kata Long 780-1400)
   - vo-script.md -> cek bab Long: 4-8 bab, maks 170 kata per bab
   - chapters.json -> cek durasi bab maks 90 dtk
   - beats.json / .json lain -> lint headline setiap scenes[] + aturan beat sheet
     (lint-beats-rules.mjs: panjang adegan, jarak shot, B-roll, panjang & gema headline)
   Exit 1 bila ada issue.
   ========================================================================= */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { lintText, lintChapters, lintChapterDurations } from './lib/lint-vo-rules.mjs';
import { lintBeats } from './lib/lint-beats-rules.mjs';

const argv = process.argv.slice(2);
const twists = argv.includes('--twist2') ? 2 : 1;
const files = argv.filter(a => !a.startsWith('--'));
if (!files.length) {
  console.error('Pakai: node studio/engine/lint-vo.mjs <vo-short-clean.txt|vo-long-clean.txt|vo-script.md|chapters.json|beats.json> ... [--twist2]');
  process.exit(1);
}

let failed = false;
for (const f of files) {
  const txt = await readFile(f, 'utf8');
  const issues = [];
  const base = path.basename(f).toLowerCase();
  if (base === 'vo-script.md') {
    issues.push(...lintChapters(txt).issues);
  } else if (base === 'chapters.json') {
    issues.push(...lintChapterDurations(JSON.parse(txt)).issues);
  } else if (base.endsWith('.json')) {
    const data = JSON.parse(txt);
    for (const sc of data.scenes || []) {
      if (!sc.headline) continue;
      for (const i of lintText(sc.headline, { kind: 'headline' }).issues) issues.push({ scene: sc.id, ...i });
    }
    // beats.json tanpa field format di folder short/ tetap dinilai dengan aturan Short
    const inShort = path.resolve(f).split(path.sep).map(x => x.toLowerCase()).includes('short');
    issues.push(...lintBeats(data, { format: inShort ? '9x16' : null }).issues);
  } else {
    const kind = /vo-short/i.test(path.basename(f)) ? 'vo-short' : 'vo-long';
    issues.push(...lintText(txt, { kind, twists }).issues);
  }
  if (issues.length) {
    failed = true;
    console.log(`LINT_FAIL ${f}`);
    for (const i of issues) console.log(JSON.stringify(i));
  } else {
    console.log(`LINT_OK ${f}`);
  }
}
process.exit(failed ? 1 : 0);

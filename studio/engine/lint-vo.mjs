/* =========================================================================
   Lint Naskah VO & Headline (lint-vo.mjs)
     node studio/engine/lint-vo.mjs <file...>
   - vo-short-clean.txt -> kind vo-short (cek jumlah kata 120-240)
   - vo-long-clean.txt / .txt lain -> kind vo-long
   - beats.json -> lint field headline setiap scenes[]
   Exit 1 bila ada issue.
   ========================================================================= */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { lintText } from './lib/lint-vo-rules.mjs';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Pakai: node studio/engine/lint-vo.mjs <vo-short-clean.txt|vo-long-clean.txt|beats.json> ...');
  process.exit(1);
}

let failed = false;
for (const f of files) {
  const txt = await readFile(f, 'utf8');
  const issues = [];
  if (f.toLowerCase().endsWith('.json')) {
    const data = JSON.parse(txt);
    for (const sc of data.scenes || []) {
      if (!sc.headline) continue;
      for (const i of lintText(sc.headline, { kind: 'headline' }).issues) issues.push({ scene: sc.id, ...i });
    }
  } else {
    const kind = /vo-short/i.test(path.basename(f)) ? 'vo-short' : 'vo-long';
    issues.push(...lintText(txt, { kind }).issues);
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

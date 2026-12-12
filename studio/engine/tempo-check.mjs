/* =========================================================================
   Tempo Gate CLI (tempo-check.mjs)
     node studio/engine/tempo-check.mjs <file.html> [--long] [--hook-max n] [--body-max n]
   Preset Short (default): hook 10 dtk @2,5 dtk, isi 4 dtk.
   Preset Long (--long):   hook 20 dtk @3,5 dtk, isi 6 dtk.
   Bab lanjutan (OPENER.OFFSET > 0) tidak punya hook: semua dinilai batas isi.
   Exit 0 = TEMPO_OK, 1 = TEMPO_FAIL, 2 = TEMPO_SKIP (motion-kit lama).
   ========================================================================= */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';
import { findTempoGaps, tempoOptions } from './lib/tempo.mjs';

const USAGE = 'Pakai: node studio/engine/tempo-check.mjs <file.html> [--long] [--hook-max n] [--body-max n]';
const args = process.argv.slice(2);
const long = args.includes('--long');
const VALUE_FLAGS = ['--hook-max', '--body-max'];
const htmlFile = args.find((a, i) => !a.startsWith('--') && !VALUE_FLAGS.includes(args[i - 1]));
const overrides = {};
for (const [flag, key] of [['--hook-max', 'hookMax'], ['--body-max', 'bodyMax']]) {
  const i = args.indexOf(flag);
  if (i < 0) continue;
  const raw = args[i + 1];
  const v = raw === undefined || raw.startsWith('--') || raw.trim() === '' ? NaN : Number(raw);
  if (!Number.isFinite(v) || v <= 0) {
    console.error(`Error: ${flag} butuh angka positif, dapat "${raw ?? ''}".`);
    process.exit(1);
  }
  overrides[key] = v;
}

if (!htmlFile) {
  console.error(USAGE);
  process.exit(1);
}

const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
let code = 0;
try {
  await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
  await cdp.waitOpenerReady();
  const raw = await cdp.evalJs(
    `JSON.stringify(window.OPENER.tempoEvents ? { dur: window.OPENER.DURATION, offset: Number(window.OPENER.OFFSET || 0), ev: window.OPENER.tempoEvents() } : null)`
  );
  const data = JSON.parse(raw);
  if (!data) {
    console.log('TEMPO_SKIP: motion-kit lama (OPENER.tempoEvents tidak ada)');
    code = 2;
  } else {
    const opts = { ...tempoOptions({ long, offset: data.offset }), ...overrides };
    const r = findTempoGaps(data.ev, data.dur, opts);
    const tag = `${long ? 'long' : 'short'} hook=${opts.hookEnd}s@${opts.hookMax} body=${opts.bodyMax}`;
    if (r.ok) {
      console.log(`TEMPO_OK maxGap=${r.maxGap} (${tag})`);
    } else {
      console.log(`TEMPO_FAIL maxGap=${r.maxGap} (${tag})`);
      for (const v of r.violations) console.log(JSON.stringify(v));
      code = 1;
    }
  }
} finally {
  await cdp.close();
}
process.exit(code);

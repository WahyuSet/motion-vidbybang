/* =========================================================================
   Tempo Gate CLI (tempo-check.mjs)
     node studio/engine/tempo-check.mjs <file.html> [--hook-max 2.5] [--body-max 4]
   Exit 0 = TEMPO_OK, 1 = TEMPO_FAIL, 2 = TEMPO_SKIP (motion-kit lama).
   ========================================================================= */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';
import { findTempoGaps } from './lib/tempo.mjs';

const args = process.argv.slice(2);
const htmlFile = args.find(a => !a.startsWith('--') && !/^\d/.test(a));
const num = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 ? Number(args[i + 1]) : def;
};

if (!htmlFile) {
  console.error('Pakai: node studio/engine/tempo-check.mjs <file.html> [--hook-max 2.5] [--body-max 4]');
  process.exit(1);
}

const cdp = await launchCdp({ width: 1080, height: 1920, gpu: false });
let code = 0;
try {
  await cdp.navigate(pathToFileURL(path.resolve(htmlFile)).href + '?clean=1');
  await cdp.waitOpenerReady();
  const raw = await cdp.evalJs(
    `JSON.stringify(window.OPENER.tempoEvents ? { dur: window.OPENER.DURATION, ev: window.OPENER.tempoEvents() } : null)`
  );
  const data = JSON.parse(raw);
  if (!data) {
    console.log('TEMPO_SKIP: motion-kit lama (OPENER.tempoEvents tidak ada)');
    code = 2;
  } else {
    const r = findTempoGaps(data.ev, data.dur, { hookMax: num('--hook-max', 2.5), bodyMax: num('--body-max', 4) });
    if (r.ok) {
      console.log(`TEMPO_OK maxGap=${r.maxGap}`);
    } else {
      console.log(`TEMPO_FAIL maxGap=${r.maxGap}`);
      for (const v of r.violations) console.log(JSON.stringify(v));
      code = 1;
    }
  }
} finally {
  await cdp.close();
}
process.exit(code);

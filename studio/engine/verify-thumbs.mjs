/* =========================================================================
   Verifikasi Mandiri render-thumb.mjs (Zero external deps)
   Menguji:
     1. Kompatibilitas mundur thumb.json lama (tanpa field layout)
     2. 6 layout preset + 2 mode custom (inline & customFile) via variants[]
     3. Dimensi eksak PNG (1280x720 & 1080x1920) & mode --safezone
     4. Validasi error untuk nama layout tidak dikenal
     5. Mencetak contact sheet 16:9 & 9:16 ke .tmp/verify-thumbs/ untuk cek mata
   Pakai:
     node studio/engine/verify-thumbs.mjs
   ========================================================================= */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const renderer = path.join(__dirname, 'render-thumb.mjs');
const workDir = path.join(repoRoot, '.tmp', 'verify-thumbs');

const mapNusantara = path.join(repoRoot, 'studio/assets/maps/nusantara-archival.jpg');
const mapEropa = path.join(repoRoot, 'studio/assets/maps/eropa-mediterania-archival.jpg');
const mapDunia = path.join(repoRoot, 'studio/assets/maps/dunia-archival.jpg');

function runRenderer(cfgPath, extraArgs = []) {
  return spawnSync(process.execPath, [renderer, cfgPath, ...extraArgs], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
}

async function assertPng(filePath, expW, expH) {
  const buf = await readFile(filePath);
  assert.ok(buf.length > 15_000, `PNG terlalu kecil (${buf.length} B): ${filePath}`);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Header PNG tidak valid: ${filePath}`);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  assert.equal(w, expW, `Lebar salah (${w} != ${expW}): ${filePath}`);
  assert.equal(h, expH, `Tinggi salah (${h} != ${expH}): ${filePath}`);
}

await rm(workDir, { recursive: true, force: true });
await mkdir(workDir, { recursive: true });

// 1. Uji kompatibilitas mundur (legacy thumb.json tanpa "layout")
const legacyCfg = {
  heroImage: mapEropa,
  tag: 'ARSIP LAMA',
  titleLines: ['TES LEGACY'],
  highlightLine: 'DEFAULT',
  stamp: 'TERBUKTI',
  out16: 'out/legacy-16x9.png',
  out9: 'out/legacy-9x16.png'
};
const legacyPath = path.join(workDir, 'legacy.json');
await writeFile(legacyPath, JSON.stringify(legacyCfg, null, 2), 'utf8');
const rLegacy = runRenderer(legacyPath);
assert.equal(rLegacy.status, 0, `Legacy gagal:\n${rLegacy.stderr}\n${rLegacy.stdout}`);
await assertPng(path.join(workDir, 'out/legacy-16x9.png'), 1280, 720);
await assertPng(path.join(workDir, 'out/legacy-9x16.png'), 1080, 1920);
console.log('PASS [1/4] Backward compatibility (legacy thumb.json)');

// 2. Uji file HTML kustom terpisah (customFile16 & customFile9)
const customFile16 = path.join(workDir, 'custom-16.html');
const customFile9 = path.join(workDir, 'custom-9.html');
await writeFile(customFile16, `<!doctype html><html><body style="margin:0;width:1280px;height:720px;background:linear-gradient(135deg,#0D1117,#1A2535);color:#F0ECE2;font-family:sans-serif;display:grid;place-items:center"><div style="border:6px solid #E2A83B;padding:40px 64px;text-align:center"><div style="font-size:28px;color:#E2A83B;letter-spacing:.15em">CUSTOM FILE 16:9</div><div style="font-size:96px;font-weight:900;margin-top:12px">DIAGRAM TOPIK</div></div></body></html>`, 'utf8');
await writeFile(customFile9, `<!doctype html><html><body style="margin:0;width:1080px;height:1920px;background:linear-gradient(180deg,#0D1117,#1A2535);color:#F0ECE2;font-family:sans-serif;display:grid;place-items:center"><div style="border:6px solid #E2A83B;padding:56px 48px;text-align:center;width:820px"><div style="font-size:34px;color:#E2A83B;letter-spacing:.15em">CUSTOM FILE 9:16</div><div style="font-size:108px;font-weight:900;margin-top:18px">DIAGRAM TOPIK</div></div></body></html>`, 'utf8');

// 3. Uji seluruh 7 preset + 2 mode custom via variants[] (dengan --safezone untuk QA visual)
const allCfg = {
  heroImage: mapNusantara,
  tag: 'ARSIP SEJARAH',
  variants: [
    {
      layout: 'full-hero',
      heroImage: mapEropa,
      tag: 'ARSIP 1938 · FULL HERO',
      titleLines: ['BERLAYAR', '3 PEKAN KE'],
      highlightLine: 'PRANCIS',
      stamp: 'TANPA KUALIFIKASI',
      out16: 'out/00-full-hero-16.png',
      out9: 'out/00-full-hero-9.png'
    },
    {
      layout: 'split-focus',
      heroImage: mapEropa,
      titleLines: ['PERANG', 'GARA-GARA'],
      highlightLine: 'EMBER?!',
      stamp: 'BUKAN PEMICUNYA',
      out16: 'out/01-split-focus-16.png',
      out9: 'out/01-split-focus-9.png'
    },
    {
      layout: 'versus-clash',
      leftImage: mapEropa,
      rightImage: mapNusantara,
      leftTag: 'MITOS LAMA',
      rightTag: 'FAKTA ARSIP',
      titleLines: ['SIAPA YANG'],
      highlightLine: 'MENANG?!',
      out16: 'out/02-versus-clash-16.png',
      out9: 'out/02-versus-clash-9.png'
    },
    {
      layout: 'portrait-stat',
      heroImage: mapDunia,
      portraitName: 'EKSPEDISI ARSIP',
      statBig: '30.000',
      tag: 'SKALA NYATA',
      titleLines: ['PASUKAN'],
      highlightLine: 'LENYAP?!',
      out16: 'out/03-portrait-stat-16.png',
      out9: 'out/03-portrait-stat-9.png'
    },
    {
      layout: 'doc-evidence',
      heroImage: mapEropa,
      docHeader: 'BERKAS ARSIP · NO. 1667',
      titleLines: ['SURAT YANG'],
      highlightLine: 'DISEMBUNYIKAN',
      stamp: 'DEKLASIFIKASI',
      out16: 'out/04-doc-evidence-16.png',
      out9: 'out/04-doc-evidence-9.png'
    },
    {
      layout: 'map-mystery',
      heroImage: mapNusantara,
      tag: 'PETA SEJARAH',
      titleLines: ['REBUTAN'],
      highlightLine: 'PULAU REMPAH',
      out16: 'out/05-map-mystery-16.png',
      out9: 'out/05-map-mystery-9.png'
    },
    {
      layout: 'spotlight-red',
      heroImage: mapDunia,
      titleLines: ['LIHAT', 'BAGIAN'],
      highlightLine: 'INI!!',
      out16: 'out/06-spotlight-red-16.png',
      out9: 'out/06-spotlight-red-9.png'
    },
    {
      layout: 'custom',
      customCss: '.cx-card{position:absolute;right:64px;top:92px;width:440px;height:460px;border:5px solid #E2A83B;overflow:hidden}.cx-card img{width:100%;height:100%;object-fit:cover}.cx-card9{position:absolute;left:90px;right:90px;top:430px;height:480px;border:5px solid #E2A83B;overflow:hidden}.cx-card9 img{width:100%;height:100%;object-fit:cover}',
      customHtml16: `<div class="tag" style="left:56px;top:52px;font-size:26px;padding:8px 18px">CUSTOM INLINE</div><div class="title" style="left:56px;top:148px;font-size:122px">LAYOUT<br>BEBAS<br><span class="hl">TOPIK</span></div><div class="cx-card"><img src="{{asset:heroImage}}" alt=""></div>`,
      customHtml9: `<div class="cx-card9"><img src="{{asset:heroImage}}" alt=""></div><div class="title" style="left:60px;right:60px;top:980px;text-align:center;font-size:126px">LAYOUT BEBAS<br><span class="hl">SESUAI TOPIK</span></div>`,
      out16: 'out/07-custom-inline-16.png',
      out9: 'out/07-custom-inline-9.png'
    },
    {
      layout: 'custom',
      customFile16: 'custom-16.html',
      customFile9: 'custom-9.html',
      out16: 'out/08-custom-file-16.png',
      out9: 'out/08-custom-file-9.png'
    }
  ]
};

const allPath = path.join(workDir, 'all-variants.json');
await writeFile(allPath, JSON.stringify(allCfg, null, 2), 'utf8');
const rAll = runRenderer(allPath, ['--safezone']);
assert.equal(rAll.status, 0, `Multi-variant gagal:\n${rAll.stderr}\n${rAll.stdout}`);

for (const v of allCfg.variants) {
  await assertPng(path.join(workDir, v.out16), 1280, 720);
  await assertPng(path.join(workDir, v.out9), 1080, 1920);
}
console.log('PASS [2/4] All 7 presets + 2 custom modes (18 files verified exact 1280x720 & 1080x1920)');

// 4. Uji penolakan layout tidak valid
const badPath = path.join(workDir, 'bad-layout.json');
await writeFile(badPath, JSON.stringify({ layout: 'layout-ngawur', out16: 'out/bad.png' }), 'utf8');
const rBad = runRenderer(badPath);
assert.notEqual(rBad.status, 0, 'Layout tidak valid seharusnya gagal');
assert.match(rBad.stderr, /tidak valid/, 'Pesan error layout tidak valid kurang jelas');
console.log('PASS [3/4] Invalid layout rejection');

// 5. Bangun contact sheet visual 16:9 & 9:16 untuk inspeksi mata
async function buildSheet(items, cols, w, h, outFile) {
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#080B10;color:#F0ECE2;font-family:monospace">
    <div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px">
      ${items.map(it => `<div style="background:#131A24;border:1px solid #2A3546;padding:10px"><div style="font-size:14px;margin-bottom:8px;color:#E2A83B">${it.label}</div><img src="${pathToFileURL(it.file).href}" style="width:100%;display:block"></div>`).join('')}
    </div>
  </body></html>`;
  const tmpHtml = path.join(workDir, `sheet-${path.basename(outFile, '.png')}.html`);
  await writeFile(tmpHtml, html, 'utf8');
  const cdp = await launchCdp({ width: w, height: h });
  try {
    await cdp.navigate(pathToFileURL(tmpHtml).href);
    for (let i = 0; i < 40; i++) {
      const ok = await cdp.evalJs(`[...document.images].every(im => im.complete && im.naturalWidth > 0)`);
      if (ok) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await writeFile(outFile, Buffer.from(shot.data, 'base64'));
  } finally {
    await cdp.close();
  }
}

const items16 = allCfg.variants.map((v, i) => ({
  label: `${String(i + 1).padStart(2, '0')} · ${v.layout}${v.customFile16 ? ' (file)' : v.customHtml16 ? ' (inline)' : ''}`,
  file: path.join(workDir, v.out16)
}));
const items9 = allCfg.variants.map((v, i) => ({
  label: `${String(i + 1).padStart(2, '0')} · ${v.layout}${v.customFile9 ? ' (file)' : v.customHtml9 ? ' (inline)' : ''}`,
  file: path.join(workDir, v.out9)
}));

await buildSheet(items16, 3, 1650, 1400, path.join(workDir, 'sheet-16x9.png'));
await buildSheet(items9, 3, 1320, 2100, path.join(workDir, 'sheet-9x16.png'));
console.log('PASS [4/4] Contact sheets generated in .tmp/verify-thumbs/');
console.log('ALL_VERIFY_THUMBS_PASSED');

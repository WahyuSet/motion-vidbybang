/* =========================================================================
   Licensed Archival Asset Fetcher (studio/engine/fetch-assets.mjs)
   Zero external npm deps. Memudahkan izin access_grants automation tanpa
   wildcard download PowerShell/curl acak.

   Pakai:
     node studio/engine/fetch-assets.mjs search "<query>" [--limit 8]
     node studio/engine/fetch-assets.mjs download <spec.json> <assetsDir>
     node studio/engine/fetch-assets.mjs --dry-run

   Format spec.json:
     [
       {
         "file": "01-great-zimbabwe.jpg",
         "url": "https://upload.wikimedia.org/...",
         "title": "Great Enclosure, Great Zimbabwe",
         "author": "Author Name",
         "license": "CC BY-SA 4.0",
         "sourceUrl": "https://commons.wikimedia.org/wiki/File:..."
       }
     ]
   ========================================================================= */
import { toWikimediaThumb } from './lib/wikimedia.mjs';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const USER_AGENT = 'JejakalaStudioBot/1.0 (Archival Educational Video Studio; contact: local)';
const MIN_LONG_SIDE = 800;

function stripHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function probeMediaSize(filePath) {
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  if (r.status !== 0) return null;
  try {
    const parsed = JSON.parse(r.stdout);
    const st = parsed?.streams?.[0];
    if (!st?.width || !st?.height) return null;
    return { width: Number(st.width), height: Number(st.height) };
  } catch {
    return null;
  }
}

async function searchWikimedia(query, limit = 8) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: query,
    gsrlimit: String(Math.min(Math.max(limit, 1), 20)),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    format: 'json',
  });
  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    throw new Error(`Wikimedia API HTTP ${res.status}`);
  }
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  const results = [];
  for (const p of pages) {
    const info = p?.imageinfo?.[0];
    if (!info?.url) continue;
    const mime = String(info.mime || '');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue;
    const width = Number(info.width || 0);
    const height = Number(info.height || 0);
    if (Math.max(width, height) < MIN_LONG_SIDE) continue;
    const meta = info.extmetadata || {};
    results.push({
      title: stripHtml(meta.ObjectName?.value || p.title?.replace(/^File:/, '')),
      url: toWikimediaThumb(info.url, { originalWidth: width }),
      originalUrl: info.url,
      width,
      height,
      mime,
      author: stripHtml(meta.Artist?.value) || 'Unknown / Archival',
      license: stripHtml(meta.LicenseShortName?.value) || 'Public Domain / Check Source',
      sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title || '')}`,
    });
  }
  results.sort((a, b) => Math.max(b.width, b.height) - Math.max(a.width, a.height));
  return results;
}

async function downloadBatch(specPath, assetsDir) {
  const raw = JSON.parse(await readFile(path.resolve(specPath), 'utf8'));
  const items = Array.isArray(raw) ? raw : raw.assets || [];
  if (!items.length) throw new Error('spec.json kosong.');

  const absDir = path.resolve(assetsDir);
  await mkdir(absDir, { recursive: true });

  const manifestPath = path.join(absDir, 'assets-manifest.json');
  let manifest = [];
  if (existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(await readFile(manifestPath, 'utf8'));
      manifest = Array.isArray(existing) ? existing : existing.assets || [];
    } catch {
      manifest = [];
    }
  }
  const byFile = new Map(manifest.map(m => [m.file, m]));

  const summary = { downloaded: [], failed: [] };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const safeName = path.basename(String(item.file || '')).replace(/[^a-zA-Z0-9._-]/g, '-');
    if (!safeName || !item.url) {
      summary.failed.push({ file: item.file, error: 'file atau url kosong' });
      continue;
    }
    const target = path.join(absDir, safeName);
    if (existsSync(target) && byFile.has(safeName)) {
      const existingDims = probeMediaSize(target);
      if (existingDims && Math.max(existingDims.width, existingDims.height) >= MIN_LONG_SIDE) {
        summary.downloaded.push(byFile.get(safeName));
        continue;
      }
    }
    try {
      if (idx > 0) await sleep(1800);
      let res = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        res = await fetch(toWikimediaThumb(item.url, { originalWidth: Number(item.width || 0) }), {
          headers: { 'User-Agent': USER_AGENT },
          redirect: 'follow',
          signal: AbortSignal.timeout(45000),
        });
        if (res.status === 429 || res.status === 503) {
          const retryAfter = Number(res.headers.get('retry-after')) || (attempt + 1) * 4;
          await sleep(Math.min(retryAfter, 12) * 1000);
          continue;
        }
        break;
      }
      if (!res || !res.ok) throw new Error(`HTTP ${res?.status || 'ERR'}`);
      const ctype = String(res.headers.get('content-type') || '').toLowerCase();
      if (!ctype.startsWith('image/') && !ctype.startsWith('video/') && !ctype.includes('octet-stream')) {
        throw new Error(`Content-Type tidak valid: ${ctype}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4096) throw new Error(`Ukuran file terlalu kecil (${buf.length} bytes)`);
      await writeFile(target, buf);

      const dims = probeMediaSize(target);
      if (!dims || Math.max(dims.width, dims.height) < MIN_LONG_SIDE) {
        await unlink(target).catch(() => {});
        throw new Error(`Resolusi terlalu kecil / file bukan media valid (${JSON.stringify(dims)})`);
      }

      const entry = {
        file: safeName,
        title: item.title || safeName,
        author: item.author || 'Unknown / Archival',
        license: item.license || 'Public Domain',
        sourceUrl: item.sourceUrl || item.url,
        width: dims.width,
        height: dims.height,
      };
      byFile.set(safeName, entry);
      summary.downloaded.push(entry);
    } catch (err) {
      summary.failed.push({ file: safeName, url: item.url, error: err instanceof Error ? err.message : String(err) });
    }
  }

  await writeFile(manifestPath, JSON.stringify([...byFile.values()], null, 2) + '\n', 'utf8');
  console.log('FETCH_RESULT', JSON.stringify({ manifestPath, ...summary }, null, 2));
  if (summary.downloaded.length === 0) process.exit(1);
}

const args = process.argv.slice(2);
if (args.includes('--dry-run')) {
  console.log(JSON.stringify({ mode: 'dry-run', subcommands: ['search', 'download'], minLongSide: MIN_LONG_SIDE }, null, 2));
  process.exit(0);
}

const cmd = args[0];
if (cmd === 'search') {
  const limitIdx = args.indexOf('--limit');
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) || 8 : 8;
  const query = args.slice(1).filter((_, idx, arr) => {
    const absIdx = idx + 1;
    return absIdx !== limitIdx && absIdx !== limitIdx + 1;
  }).join(' ').trim();
  if (!query) {
    console.error('Pakai: node studio/engine/fetch-assets.mjs search "<query>" [--limit 8]');
    process.exit(1);
  }
  const results = await searchWikimedia(query, limit);
  console.log(JSON.stringify(results, null, 2));
} else if (cmd === 'download') {
  const [, specPath, assetsDir] = args;
  if (!specPath || !assetsDir) {
    console.error('Pakai: node studio/engine/fetch-assets.mjs download <spec.json> <assetsDir>');
    process.exit(1);
  }
  await downloadBatch(specPath, assetsDir);
} else {
  console.error('Pakai: node studio/engine/fetch-assets.mjs <search|download|--dry-run> ...');
  process.exit(1);
}

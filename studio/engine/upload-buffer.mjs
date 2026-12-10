/* =========================================================================
   Multi-Channel Buffer Uploader (studio/engine/upload-buffer.mjs)
   Zero external npm deps.
   - Upload 1x MP4 lokal ke https://uploads.buffer.com/uploads (protokol tus)
   - Mode default: Auto-Schedule 19:00 WIB (mode: customScheduled, saveToDraft: false)
   - Mendukung --mode draft (saveToDraft: true) maupun --mode scheduled
   - Siap 1 channel (YouTube Shorts) maupun multi-channel (TikTok, IG, FB)

   Pakai:
     node studio/engine/upload-buffer.mjs --list-channels
     node studio/engine/upload-buffer.mjs --video <file.mp4> --caption-file <caption.txt> [--title "..."] [--mode scheduled|draft] [--due-at <ISO>] [--channels id1,id2] [--thumb-ms 1200]
     node studio/engine/upload-buffer.mjs --dry-run
   ========================================================================= */
import { existsSync } from 'node:fs';
import { open, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv } from './lib/env.mjs';

loadEnv();

const GRAPHQL_URL = 'https://api.buffer.com';
const TUS_UPLOAD_URL = 'https://uploads.buffer.com/uploads';
const CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB per tus PATCH chunk

function parseArgs(argv) {
  const opts = { listChannels: false, dryRun: false, thumbMs: 1200 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list-channels') opts.listChannels = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--video') opts.video = argv[++i];
    else if (a === '--asset-id') opts.assetId = argv[++i];
    else if (a === '--title') opts.title = argv[++i];
    else if (a === '--mode') opts.postMode = (argv[++i] || '').toLowerCase();
    else if (a === '--due-at') opts.dueAt = argv[++i];
    else if (a === '--caption') opts.caption = argv[++i];
    else if (a === '--caption-file') opts.captionFile = argv[++i];
    else if (a === '--channels') opts.channels = argv[++i];
    else if (a === '--org') opts.orgId = argv[++i];
    else if (a === '--thumb-ms') opts.thumbMs = Number(argv[++i]) || 0;
  }
  return opts;
}

function computeNextWibDueAt(hhmm = '19:00') {
  const [hhRaw, mmRaw] = String(hhmm || '19:00').split(':');
  const hh = String(Math.min(23, Math.max(0, Number(hhRaw) || 19))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(mmRaw) || 0))).padStart(2, '0');
  const nowMs = Date.now();
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wibNow = new Date(nowMs + wibOffsetMs);
  const yyyy = wibNow.getUTCFullYear();
  const mo = String(wibNow.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(wibNow.getUTCDate()).padStart(2, '0');
  let targetMs = Date.parse(`${yyyy}-${mo}-${dd}T${hh}:${mm}:00+07:00`);
  // Jika sudah lewat (atau < 5 menit lagi), geser ke besok jam target WIB
  if (targetMs <= nowMs + 5 * 60 * 1000) {
    targetMs += 24 * 60 * 60 * 1000;
  }
  const targetWib = new Date(targetMs + wibOffsetMs);
  const wibLabel =
    `${targetWib.getUTCFullYear()}-${String(targetWib.getUTCMonth() + 1).padStart(2, '0')}-${String(targetWib.getUTCDate()).padStart(2, '0')} ${hh}:${mm} WIB`;
  return { isoUtc: new Date(targetMs).toISOString(), wibLabel };
}

function getChannelIds(argVal) {
  const raw = argVal || process.env.BUFFER_CHANNEL_IDS || '';
  return raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

async function gql(apiKey, query, variables = {}) {
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(45000),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Buffer GraphQL HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (!res.ok || json.errors?.length) {
    throw new Error(`Buffer GraphQL error (HTTP ${res.status}): ${JSON.stringify(json.errors || json).slice(0, 400)}`);
  }
  return json.data;
}

async function fetchOrganizations(apiKey) {
  const data = await gql(
    apiKey,
    `query ListOrgs {
      account {
        organizations {
          id
          name
        }
      }
    }`
  );
  const orgs = data?.account?.organizations || [];
  for (const org of orgs) {
    const chData = await gql(
      apiKey,
      `query ListChannels($orgId: OrganizationId!) {
        channels(input: { organizationId: $orgId }) {
          id
          name
          service
        }
      }`,
      { orgId: org.id }
    );
    org.channels = chData?.channels || [];
  }
  return orgs;
}

function encodeTusMeta(obj) {
  return Object.entries(obj)
    .map(([k, v]) => `${k} ${Buffer.from(String(v), 'utf8').toString('base64')}`)
    .join(',');
}

async function uploadVideoTus(apiKey, orgId, videoPath) {
  const absVideo = path.resolve(videoPath);
  const st = await stat(absVideo);
  const totalSize = st.size;
  if (totalSize <= 0) throw new Error(`File video kosong: ${absVideo}`);

  const createRes = await fetch(TUS_UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Tus-Resumable': '1.0.0',
      'Upload-Length': String(totalSize),
      'Upload-Metadata': encodeTusMeta({
        filename: path.basename(absVideo),
        filetype: 'video/mp4',
        organizationId: orgId,
      }),
    },
    signal: AbortSignal.timeout(30000),
  });

  if (!createRes.ok) {
    const body = await createRes.text().catch(() => '');
    throw new Error(`Buffer tus init gagal (HTTP ${createRes.status}): ${body.slice(0, 400)}`);
  }

  const locHeader = createRes.headers.get('location');
  if (!locHeader) throw new Error('Buffer tus tidak mengembalikan header Location.');
  const uploadUrl = new URL(locHeader, TUS_UPLOAD_URL).href;

  let assetId =
    createRes.headers.get('buffer-asset-id') ||
    createRes.headers.get('upload-asset-id') ||
    null;

  const fh = await open(absVideo, 'r');
  try {
    let offset = 0;
    while (offset < totalSize) {
      const len = Math.min(CHUNK_SIZE, totalSize - offset);
      const chunk = Buffer.allocUnsafe(len);
      const { bytesRead } = await fh.read(chunk, 0, len, offset);
      const slice = bytesRead === len ? chunk : chunk.subarray(0, bytesRead);

      const patchRes = await fetch(uploadUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Tus-Resumable': '1.0.0',
          'Upload-Offset': String(offset),
          'Content-Type': 'application/offset+octet-stream',
        },
        body: slice,
        signal: AbortSignal.timeout(120000),
      });

      if (!patchRes.ok) {
        const body = await patchRes.text().catch(() => '');
        throw new Error(`Buffer tus PATCH gagal @${offset} (HTTP ${patchRes.status}): ${body.slice(0, 400)}`);
      }

      const nextOffset = Number(patchRes.headers.get('upload-offset'));
      offset = Number.isFinite(nextOffset) && nextOffset > offset ? nextOffset : offset + bytesRead;

      assetId =
        patchRes.headers.get('buffer-asset-id') ||
        patchRes.headers.get('upload-asset-id') ||
        assetId;

      if (offset >= totalSize) {
        const finalText = await patchRes.text().catch(() => '');
        if (!assetId && finalText) {
          try {
            const parsed = JSON.parse(finalText);
            assetId = parsed.id || parsed.assetId || parsed.asset?.id || null;
          } catch {
            // Non-JSON 204 response is normal for tus
          }
        }
      }
    }
  } finally {
    await fh.close();
  }

  if (!assetId) {
    // Fallback: ambil segmen ID terakhir dari URL Location tus
    const parts = new URL(uploadUrl).pathname.split('/').filter(Boolean);
    assetId = parts[parts.length - 1] || null;
  }
  if (!assetId) throw new Error('Upload tus selesai tetapi Asset ID tidak ditemukan.');
  return { assetId, bytes: totalSize };
}

async function createPostForChannel(apiKey, { channelId, service, title, text, assetId, thumbMs, postMode, dueAtIso }) {
  const mutation = `mutation CreateShortPost($input: CreatePostInput!) {
    createPost(input: $input) {
      ... on PostActionSuccess {
        post {
          id
          status
          dueAt
          text
        }
      }
      ... on MutationError {
        message
      }
    }
  }`;

  const isScheduled = postMode === 'scheduled';
  const ytTitle = (title || text.split(/\r?\n/).find(l => l.trim()) || 'Jejakala Short').trim().slice(0, 100);
  const ytPrivacy = (process.env.BUFFER_YOUTUBE_PRIVACY || 'public').toLowerCase();
  const postMetadata =
    service === 'youtube'
      ? {
          youtube: {
            title: ytTitle,
            categoryId: process.env.BUFFER_YOUTUBE_CATEGORY_ID || '27',
            madeForKids: false,
            ...(isScheduled ? { privacy: ytPrivacy } : {}),
          },
        }
      : undefined;

  const buildInput = includeThumb => ({
    channelId,
    text,
    schedulingType: 'automatic',
    mode: isScheduled ? 'customScheduled' : 'addToQueue',
    saveToDraft: !isScheduled,
    ...(isScheduled ? { dueAt: dueAtIso } : {}),
    ...(postMetadata ? { metadata: postMetadata } : {}),
    assets: [
      {
        video: includeThumb && thumbMs > 0
          ? { id: assetId, metadata: { thumbnailOffset: thumbMs } }
          : { id: assetId },
      },
    ],
  });

  // Coba dengan thumbnailOffset dulu; jika channel (mis. YouTube) menolak field metadata tersebut, ulang tanpa metadata
  for (const includeThumb of thumbMs > 0 ? [true, false] : [false]) {
    try {
      const data = await gql(apiKey, mutation, { input: buildInput(includeThumb) });
      const res = data?.createPost;
      if (res?.post?.id) {
        return {
          channelId,
          service,
          postId: res.post.id,
          status: res.post.status || (isScheduled ? 'scheduled' : 'draft'),
          dueAt: res.post.dueAt || (isScheduled ? dueAtIso : null),
        };
      }
      const errMsg = res?.message || JSON.stringify(res);
      if (includeThumb && /thumbnail|metadata/i.test(errMsg)) continue;
      throw new Error(errMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (includeThumb && /thumbnail|metadata/i.test(msg)) continue;
      throw err;
    }
  }
  throw new Error('Gagal membuat post Buffer.');
}

const opts = parseArgs(process.argv.slice(2));
const apiKey = process.env.BUFFER_API_KEY || '';
const channelIds = getChannelIds(opts.channels);
const postMode = opts.postMode || (process.env.BUFFER_POST_MODE || 'scheduled').toLowerCase();
const targetWib = process.env.BUFFER_TARGET_PUBLISH_WIB || '19:00';
const computedDue = computeNextWibDueAt(targetWib);
const dueAtIso = opts.dueAt || computedDue.isoUtc;
const scheduledLabel = opts.dueAt || computedDue.wibLabel;

if (opts.dryRun) {
  console.log(
    JSON.stringify(
      {
        mode: 'dry-run',
        hasBufferApiKey: Boolean(apiKey),
        orgId: opts.orgId || process.env.BUFFER_ORG_ID || '(auto-detect)',
        channelIds,
        postMode,
        targetPublishWib: targetWib,
        scheduledLabel: postMode === 'scheduled' ? scheduledLabel : null,
        dueAtIso: postMode === 'scheduled' ? dueAtIso : null,
        youtubePrivacy: process.env.BUFFER_YOUTUBE_PRIVACY || 'public',
        thumbMs: opts.thumbMs,
        saveToDraft: postMode !== 'scheduled',
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (!apiKey) {
  console.error('BUFFER_API_KEY belum diisi di .env.');
  process.exit(1);
}

if (opts.listChannels) {
  const orgs = await fetchOrganizations(apiKey);
  console.log(JSON.stringify({ organizations: orgs }, null, 2));
  process.exit(0);
}

if (!opts.assetId && (!opts.video || !existsSync(path.resolve(opts.video)))) {
  console.error('Pakai: node studio/engine/upload-buffer.mjs --video <file.mp4> --caption-file <caption.txt> [--title "..."] [--channels id1,id2]');
  process.exit(1);
}

if (!channelIds.length) {
  console.error('BUFFER_CHANNEL_IDS belum diisi di .env (atau pass --channels id1,id2). Jalankan --list-channels untuk melihat ID.');
  process.exit(1);
}

const caption = opts.caption
  ? opts.caption.trim()
  : opts.captionFile
    ? (await readFile(path.resolve(opts.captionFile), 'utf8')).trim()
    : '';
if (!caption) {
  console.error('Caption kosong. Berikan --caption atau --caption-file.');
  process.exit(1);
}

const orgs = await fetchOrganizations(apiKey);
let orgId = opts.orgId || process.env.BUFFER_ORG_ID || orgs[0]?.id || '';
if (!orgId) {
  console.error('Gagal menemukan organizationId Buffer. Set BUFFER_ORG_ID di .env.');
  process.exit(1);
}
const serviceByChannel = new Map();
for (const o of orgs) {
  for (const c of o.channels || []) {
    serviceByChannel.set(c.id, String(c.service || '').toLowerCase());
  }
}

let assetId = opts.assetId || '';
if (!assetId) {
  console.error(`[buffer] Mengunggah video lokal ke uploads.buffer.com/uploads (org: ${orgId})...`);
  const uploaded = await uploadVideoTus(apiKey, orgId, opts.video);
  assetId = uploaded.assetId;
  console.error(`[buffer] Upload selesai (${(uploaded.bytes / 1048576).toFixed(2)} MB), assetId=${assetId}`);
}

const posts = [];
const failed = [];
for (const channelId of channelIds) {
  try {
    const p = await createPostForChannel(apiKey, {
      channelId,
      service: serviceByChannel.get(channelId) || '',
      title: opts.title,
      text: caption,
      assetId,
      thumbMs: opts.thumbMs,
      postMode,
      dueAtIso,
    });
    posts.push(p);
  } catch (err) {
    failed.push({ channelId, error: err instanceof Error ? err.message : String(err) });
  }
}

console.log(
  'BUFFER_OK',
  JSON.stringify(
    {
      orgId,
      assetId,
      postMode,
      scheduledLabel: postMode === 'scheduled' ? scheduledLabel : null,
      posts,
      failed,
    },
    null,
    2
  )
);
if (posts.length === 0) process.exit(1);

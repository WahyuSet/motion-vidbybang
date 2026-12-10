/* =========================================================================
   Telegram Bot Monitoring Notifier (studio/engine/notify-telegram.mjs)
   Zero external npm deps (native fetch + FormData + Blob).
   Mengirim status automation harian (SUCCESS_DRAFT / NEEDS_REVIEW / FAILED)
   beserta lampiran contact-sheet.png (Visual Gate) ke Telegram.

   Pakai:
     node studio/engine/notify-telegram.mjs --status SUCCESS_DRAFT --slug <slug> --title "<Judul>" [--duration 48s] [--provider elevenlabs] [--draft-id id1] [--photo qa/short/contact-sheet.png] [--note "..."] [--strict]
     node studio/engine/notify-telegram.mjs --dry-run
   ========================================================================= */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadEnv } from './lib/env.mjs';

loadEnv();

function parseArgs(argv) {
  const opts = { status: 'INFO', dryRun: false, strict: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--status') opts.status = (argv[++i] || 'INFO').toUpperCase();
    else if (a === '--slug') opts.slug = argv[++i];
    else if (a === '--title') opts.title = argv[++i];
    else if (a === '--duration') opts.duration = argv[++i];
    else if (a === '--provider') opts.provider = argv[++i];
    else if (a === '--draft-id' || a === '--post-id') opts.draftId = argv[++i];
    else if (a === '--scheduled-at') opts.scheduledAt = argv[++i];
    else if (a === '--photo') opts.photo = argv[++i];
    else if (a === '--cover') opts.cover = argv[++i];
    else if (a === '--note') opts.note = argv[++i];
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--strict') opts.strict = true;
  }
  return opts;
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildMessage(opts) {
  const badgeMap = {
    SUCCESS_SCHEDULED: '✅ <b>JEJAKALA SHORT · TERJADWAL TAYANG</b>',
    SUCCESS_DRAFT: '✅ <b>JEJAKALA SHORT · DRAFT SIAP</b>',
    NEEDS_REVIEW: '⚠️ <b>JEJAKALA SHORT · BUTUH REVIEW QA</b>',
    FAILED: '❌ <b>JEJAKALA SHORT · AUTOMATION GAGAL</b>',
  };
  const header = badgeMap[opts.status] || `ℹ️ <b>JEJAKALA SHORT · ${escHtml(opts.status)}</b>`;
  const targetWib = process.env.BUFFER_TARGET_PUBLISH_WIB || '19:00';
  const lines = [header, ''];
  if (opts.title) lines.push(`<b>Judul:</b> ${escHtml(opts.title)}`);
  if (opts.slug) lines.push(`<b>Slug:</b> <code>${escHtml(opts.slug)}</code>`);
  if (opts.duration) lines.push(`<b>Durasi:</b> ${escHtml(opts.duration)}`);
  if (opts.provider) lines.push(`<b>TTS:</b> ${escHtml(opts.provider)}`);
  if (opts.draftId) {
    const idLabel = opts.status === 'SUCCESS_SCHEDULED' ? 'Buffer Post ID' : 'Buffer Draft ID';
    lines.push(`<b>${idLabel}:</b> <code>${escHtml(opts.draftId)}</code>`);
  }
  if (opts.status === 'SUCCESS_SCHEDULED') {
    lines.push(`<b>Jadwal Tayang Otomatis:</b> ${escHtml(opts.scheduledAt || `${targetWib} WIB`)}`);
  } else if (opts.status === 'SUCCESS_DRAFT') {
    lines.push(`<b>Target Tayang:</b> ${escHtml(targetWib)} WIB (cek Drafts di Buffer)`);
  }
  if (opts.note) {
    lines.push('', escHtml(opts.note));
  }
  return lines.join('\n');
}

async function sendText(token, chatId, htmlText) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText.slice(0, 4000),
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram sendMessage gagal (HTTP ${res.status}): ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data.result?.message_id;
}

async function sendPhoto(token, chatId, photoPath, htmlCaption) {
  const buf = await readFile(path.resolve(photoPath));
  const ext = path.extname(photoPath).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  const form = new FormData();
  form.append('chat_id', chatId);
  form.append('parse_mode', 'HTML');
  form.append('caption', htmlCaption.slice(0, 1000));
  form.append('photo', new Blob([buf], { type: mime }), path.basename(photoPath));

  const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(45000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram sendPhoto gagal (HTTP ${res.status}): ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data.result?.message_id;
}

const opts = parseArgs(process.argv.slice(2));
const token = process.env.TELEGRAM_RAW_TOKEN || process.env.TELEGRAM_BOT_TOKEN || '';
const chatId = process.env.TELEGRAM_CHAT_ID || '';
const message = buildMessage(opts);

if (opts.dryRun) {
  console.log(
    JSON.stringify(
      {
        mode: 'dry-run',
        hasToken: Boolean(token),
        hasChatId: Boolean(chatId),
        hasPhoto: Boolean(opts.photo && existsSync(path.resolve(opts.photo))),
        hasCover: Boolean(opts.cover && existsSync(path.resolve(opts.cover))),
        preview: message,
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (!token || !chatId) {
  console.warn('TELEGRAM_WARN: TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diisi di .env.');
  process.exit(opts.strict ? 1 : 0);
}

try {
  let messageId;
  if (opts.photo && existsSync(path.resolve(opts.photo))) {
    if (message.length <= 1000) {
      messageId = await sendPhoto(token, chatId, opts.photo, message);
    } else {
      messageId = await sendText(token, chatId, message);
      await sendPhoto(token, chatId, opts.photo, `Visual Gate: <code>${escHtml(opts.slug || 'short')}</code>`);
    }
  } else {
    messageId = await sendText(token, chatId, message);
  }
  let coverMessageId = null;
  if (opts.cover && existsSync(path.resolve(opts.cover))) {
    coverMessageId = await sendPhoto(
      token,
      chatId,
      opts.cover,
      `🖼️ <b>Cover 9:16</b> · <code>${escHtml(opts.slug || 'short')}</code>\nSimpan gambar ini jika ingin set thumbnail custom secara manual.`
    );
  }
  console.log('TELEGRAM_OK', JSON.stringify({ chatId, messageId, coverMessageId, status: opts.status }));
} catch (err) {
  console.warn('TELEGRAM_WARN:', err instanceof Error ? err.message : String(err));
  if (opts.strict) process.exit(1);
}

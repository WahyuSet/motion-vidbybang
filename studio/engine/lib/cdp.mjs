/* =========================================================================
   Shared Chrome DevTools Protocol (CDP) Helper — Zero external npm deps.
   Dipakai bersama oleh snap.mjs, render.mjs, dan render-thumb.mjs.
   ========================================================================= */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

export function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    // Linux (Antigravity Remote Agents / Docker / Ubuntu)
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    // Windows
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  throw new Error('Chrome/Chromium/Edge tidak ditemukan. Set env CHROME_PATH ke lokasi binary browser.');
}

function getFreePort() {
  return new Promise((res, rej) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => res(port));
    });
  });
}

export async function launchCdp({ width = 1920, height = 1080, gpu = false } = {}) {
  const bin = findBrowser();
  const port = await getFreePort();
  const profileDir = await mkdtemp(path.join(os.tmpdir(), 'bm-cdp-'));

  const args = [
    `--remote-debugging-port=${port}`,
    '--headless=new',
    `--window-size=${width},${height}`,
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
    '--no-default-browser-check',
    ...(process.platform !== 'win32'
      ? ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      : []),
    `--user-data-dir=${profileDir}`,
    'about:blank'
  ];
  if (gpu) {
    args.push('--enable-gpu', '--use-gl=angle', '--ignore-gpu-blocklist');
  } else {
    args.push('--disable-gpu', '--disable-gpu-vsync');
  }

  const proc = spawn(bin, args, { stdio: 'ignore' });

  let wsUrl = null;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find(x => x.type === 'page');
      if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise(r => setTimeout(r, 180));
  }
  if (!wsUrl) {
    proc.kill();
    throw new Error('Timeout menghubungkan Chrome CDP.');
  }

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  const errors = [];

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push(d.exception?.description || d.text || 'RuntimeException');
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      errors.push(m.params.entry.text);
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  async function setViewport(w, h) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await evalJs(`window.dispatchEvent(new Event('resize'))`);
  }

  async function navigate(url) {
    await send('Page.navigate', { url });
  }

  async function evalJs(expression, awaitPromise = false) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    }
    return r.result?.value;
  }

  async function waitOpenerReady(timeoutMs = 30000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await evalJs(
        `Boolean(window.OPENER && window.OPENER.ready && (!window.OPENER.clipsReady || window.OPENER.clipsReady()) && document.fonts.status === 'loaded' && [...document.images].every(im => im.complete && im.naturalWidth > 0))`
      );
      if (ok) return;
      await new Promise(r => setTimeout(r, 180));
    }
    throw new Error('Timeout menunggu window.OPENER.ready atau aset gambar/video selesai dimuat.');
  }

  async function screenshotPng() {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    return Buffer.from(r.data, 'base64');
  }

  async function screenshotJpeg(quality = 96) {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality, optimizeForSpeed: true });
    return Buffer.from(r.data, 'base64');
  }

  async function close() {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await new Promise(r => setTimeout(r, 150));
    try { await rm(profileDir, { recursive: true, force: true }); } catch {}
  }

  return { send, setViewport, navigate, evalJs, waitOpenerReady, screenshotPng, screenshotJpeg, errors, close };
}

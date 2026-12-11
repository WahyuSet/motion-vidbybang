/* =========================================================================
   Thumbnail 16:9 & Cover Short 9:16 Generator (render-thumb.mjs)
   Palet 3: Tengah Malam & Amber (Midnight Archival)
   Mendukung:
     - 7 Layout Preset: full-hero, split-focus (default), versus-clash,
       portrait-stat (9:16 full-bleed default), doc-evidence (9:16 full-bleed
       atmosferik bila ada heroImage), map-mystery, spotlight-red
     - Mode Bebas: custom (customHtml16/9 + customCss atau customFile16/9)
     - Multi-Varian A/B: array variants[] di dalam satu thumb.json
     - Flag Opsional QA: --safezone (badge durasi YT 16:9 & zona crop 9:16)
   Pakai:
     node studio/engine/render-thumb.mjs <thumb.json> [--safezone]
   ========================================================================= */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchCdp } from './lib/cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MAP_PATH = path.resolve(__dirname, '../assets/maps/nusantara-archival.jpg');
const VALID_LAYOUTS = new Set([
  'full-hero',
  'split-focus',
  'versus-clash',
  'portrait-stat',
  'doc-evidence',
  'map-mystery',
  'spotlight-red',
  'custom'
]);

const args = process.argv.slice(2);
const showSafezone = args.includes('--safezone');
const cfgArg = args.find(a => !a.startsWith('--'));

if (!cfgArg) {
  console.error('Pakai: node studio/engine/render-thumb.mjs <thumb.json> [--safezone]');
  process.exit(1);
}

const cfgPath = path.resolve(cfgArg);
const baseDir = path.dirname(cfgPath);
const rootCfg = JSON.parse(await readFile(cfgPath, 'utf8'));

const relPath = p => (path.isAbsolute(p) ? p : path.resolve(baseDir, p));
const relUrl = p => pathToFileURL(relPath(p)).href;
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[m]));

function titleBlock(v, defaultHl = 'hl') {
  const lines = Array.isArray(v.titleLines) ? v.titleLines : ['JUDUL', 'UTAMA'];
  const hlText = v.highlightLine ?? '';
  const hlCls = v.highlightColor === 'red' ? 'hl-red' : (v.highlightColor === 'amber' ? 'hl' : defaultHl);
  const parts = lines.filter(Boolean).map(esc);
  if (hlText) parts.push(`<span class="${hlCls}">${esc(hlText)}</span>`);
  return parts.join('<br>');
}

function resolveTokens(html, v) {
  return String(html || '')
    .replace(/\{\{asset:([a-zA-Z0-9_-]+)\}\}/g, (_, key) => (v[key] ? relUrl(v[key]) : ''))
    .replace(/\{\{url:([^}]+)\}\}/g, (_, p) => relUrl(p.trim()));
}

function safezoneHtml(mode) {
  if (!showSafezone) return '';
  if (mode === '9x16') return '<div class="sz-crop-9"></div>';
  return '<div class="sz-yt-dur">08:42 · YT</div>';
}

/* =========================================================================
   7 Preset Builders (16x9: 1280x720 | 9x16: 1080x1920)
   ========================================================================= */
function buildFullHero(v, mode) {
  const heroUrl = relUrl(v.heroImage);
  const tag = mode === '9x16' ? (v.tag9 || v.tag || '') : (v.tag16 || v.tag || '');
  const heroPos = v.heroPosition || (mode === '9x16' ? '50% 40%' : '62% 48%');
  const tagHtml = tag ? `<div class="tag ${mode === '9x16' ? 'fh-tag-9' : 'fh-tag-16'}">${esc(tag)}</div>` : '';
  const stampHtml = v.stamp ? `<div class="stamp fx-stamp ${mode === '9x16' ? 'fh-stamp-9' : 'fh-stamp-16'}">${esc(v.stamp)}</div>` : '';
  const titleHtml = titleBlock(v, 'hl');

  if (mode === '9x16') {
    return `
      <img class="fh-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
      <div class="fh-grad-9"></div>
      ${tagHtml}
      <div class="title fh-title-9">${titleHtml}</div>
      ${stampHtml}`;
  }

  return `
    <img class="fh-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
    <div class="fh-grad-16"></div>
    ${tagHtml}
    <div class="title fh-title-16">${titleHtml}</div>
    ${stampHtml}`;
}

function buildSplitFocus(v, mode) {
  const heroUrl = relUrl(v.heroImage);
  const bgLeftUrl = v.bgLeftImage ? relUrl(v.bgLeftImage) : heroUrl;
  const tag = mode === '9x16' ? (v.tag9 || v.tag || 'SEJARAH') : (v.tag16 || v.tag || 'SEJARAH');
  const heroPos = v.heroPosition || '48% 36%';
  const showBracket = v.showBracket !== false;
  const stampHtml = v.stamp ? `<div class="stamp fx-stamp">${esc(v.stamp)}</div>` : '';
  const titleHtml = titleBlock(v, 'hl');

  if (mode === '9x16') {
    const b9 = v.bracket9 || { left: 290, top: 495, width: 455, height: 485 };
    const bracketSvg9 = showBracket ? `
      <svg class="sf-bracket" style="left:${b9.left}px;top:${b9.top}px;width:${b9.width}px;height:${b9.height}px" viewBox="0 0 360 390" fill="none">
        <path d="M12 85 L12 12 L85 12 M275 12 L348 12 L348 85 M348 305 L348 378 L275 378 M85 378 L12 378 L12 305" stroke="#E2A83B" stroke-width="10" stroke-linecap="round"/>
      </svg>` : '';
    return `
      <img class="sf-bg-top" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
      <div class="sf-grad-9"></div>
      <div class="tag sf-tag-9">${esc(tag)}</div>
      ${bracketSvg9}
      <div class="title sf-title-9">${titleHtml}</div>
      ${stampHtml ? stampHtml.replace('class="stamp', 'class="stamp sf-stamp-9') : ''}`;
  }

  const b16 = v.bracket16 || { left: 762, top: 162, width: 270, height: 290 };
  const bracketSvg16 = showBracket ? `
    <svg class="sf-bracket" style="left:${b16.left}px;top:${b16.top}px;width:${b16.width}px;height:${b16.height}px;overflow:visible" viewBox="0 0 270 290" fill="none">
      <path d="M10 68 L10 10 L68 10 M202 10 L260 10 L260 68 M260 222 L260 280 L202 280 M68 280 L10 280 L10 222" stroke="#E2A83B" stroke-width="8" stroke-linecap="round"/>
      <path d="M-190 270 Q-85 245 -20 175" stroke="#E2A83B" stroke-width="7" stroke-dasharray="14 10" stroke-linecap="round"/>
      <path d="M-46 176 L-16 170 L-22 199" stroke="#E2A83B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>` : '';
  return `
    <img class="sf-bg-left" src="${bgLeftUrl}" alt="">
    <img class="sf-bg-right" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
    <div class="sf-grad-16"></div>
    <div class="tag sf-tag-16">${esc(tag)}</div>
    <div class="title sf-title-16">${titleHtml}</div>
    ${stampHtml ? stampHtml.replace('class="stamp', 'class="stamp sf-stamp-16') : ''}
    ${bracketSvg16}`;
}

function buildVersusClash(v, mode) {
  const leftUrl = relUrl(v.leftImage || v.heroImage);
  const rightUrl = relUrl(v.rightImage || v.heroImage);
  const lPos = v.leftPosition || '50% 35%';
  const rPos = v.rightPosition || '50% 35%';
  const lTag = v.leftTag || 'KLAIM / KUBU A';
  const rTag = v.rightTag || 'FAKTA / KUBU B';
  const vsText = v.vsText || 'VS';
  const inlineLines = (Array.isArray(v.titleLines) ? v.titleLines : ['SIAPA YANG']).map(esc).join(' ');
  const hl = v.highlightLine ? ` <span class="${v.highlightColor === 'red' ? 'hl-red' : 'hl'}">${esc(v.highlightLine)}</span>` : '';
  const titleInline = `${inlineLines}${hl}`;

  if (mode === '9x16') {
    return `
      <div class="vc-top-9">
        <img src="${leftUrl}" alt="" style="object-position:${esc(lPos)}">
        <div class="vc-tint-red"></div>
      </div>
      <div class="vc-bot-9">
        <img src="${rightUrl}" alt="" style="object-position:${esc(rPos)}">
        <div class="vc-tint-amber"></div>
      </div>
      <div class="vc-bar-9"></div>
      <div class="tag vc-ltag-9">${esc(lTag)}</div>
      <div class="vc-emblem vc-emblem-9">${esc(vsText)}</div>
      <div class="tag tag-amber vc-rtag-9">${esc(rTag)}</div>
      <div class="title vc-title-9">${titleInline}</div>`;
  }

  return `
    <div class="vc-left-16">
      <img src="${leftUrl}" alt="" style="object-position:${esc(lPos)}">
      <div class="vc-tint-red"></div>
    </div>
    <div class="vc-right-16">
      <img src="${rightUrl}" alt="" style="object-position:${esc(rPos)}">
      <div class="vc-tint-amber"></div>
    </div>
    <div class="vc-bot-fade-16"></div>
    <svg class="full-svg" viewBox="0 0 1280 720" preserveAspectRatio="none">
      <line x1="691" y1="0" x2="589" y2="720" stroke="#F0ECE2" stroke-width="10"/>
    </svg>
    <div class="tag vc-ltag-16">${esc(lTag)}</div>
    <div class="tag tag-amber vc-rtag-16">${esc(rTag)}</div>
    <div class="vc-emblem vc-emblem-16">${esc(vsText)}</div>
    <div class="title vc-title-16">${titleInline}</div>`;
}

function buildPortraitStat(v, mode) {
  const heroUrl = relUrl(v.heroImage);
  const heroPos = v.heroPosition || '50% 25%';
  const statBig = v.statBig || '30.000';
  const tag = mode === '9x16' ? (v.tag9 || v.tag || 'SKALA NYATA') : (v.tag16 || v.tag || 'SKALA NYATA');
  const pName = v.portraitName || '';
  const titleHtml = titleBlock(v, 'hl-red');

  if (mode === '9x16') {
    if (v.fullBleed !== false) {
      return `
        <img class="psf-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
        <div class="psf-grad-9"></div>
        ${pName ? `<div class="psf-name-9">${esc(pName)}</div>` : ''}
        <div class="psf-copy-9">
          <div class="psf-stat-9">${esc(statBig)}</div>
          <div class="title psf-title-9">${titleHtml}</div>
        </div>`;
    }
    return `
      <div class="ps-bg"></div>
      <div class="ps-frame-9">
        <img src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
        <div class="ps-vignette"></div>
        ${pName ? `<div class="ps-name-9">${esc(pName)}</div>` : ''}
      </div>
      <div class="ps-copy-9">
        <div class="ps-stat-9">${esc(statBig)}</div>
        <div class="title ps-title-9">${titleHtml}</div>
      </div>`;
  }

  return `
    <div class="ps-bg"></div>
    <div class="ps-left-16">
      <img src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
      <div class="ps-vignette"></div>
      ${pName ? `<div class="ps-name-16">${esc(pName)}</div>` : ''}
    </div>
    <div class="ps-right-16">
      <div class="tag ps-tag-flow">${esc(tag)}</div>
      <div class="ps-stat-16">${esc(statBig)}</div>
      <div class="title ps-title-16">${titleHtml}</div>
    </div>`;
}

function buildDocEvidence(v, mode) {
  const heroUrl = v.heroImage ? relUrl(v.heroImage) : '';
  const heroPos = v.heroPosition || '50% 35%';
  const docHeader = v.docHeader || 'BERKAS ARSIP · DEKLASIFIKASI';
  const redactedLabel = v.redactedLabel || 'SENSOR TERBUKA';
  const stamp = v.stamp || 'DEKLASIFIKASI';
  const titleHtml = titleBlock(v, 'hl');

  if (mode === '9x16') {
    if (heroUrl && v.fullBleed !== false) {
      return `
        <img class="def-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
        <div class="def-grad-9"></div>
        <div class="def-card-9">
          <div class="de-head">${esc(docHeader)}</div>
          <div class="de-mid">
            <div class="de-redact-row">
              <span class="de-redact-bar"></span>
              <span class="de-redact-lbl">${esc(redactedLabel)}</span>
            </div>
            <div class="title de-title-9">${titleHtml}</div>
          </div>
          <div class="de-foot-9">
            <div class="stamp fx-stamp de-stamp-flow">${esc(stamp)}</div>
          </div>
        </div>`;
    }
    return `
      <div class="de-bg"></div>
      <div class="de-card-9">
        <div class="de-head">${esc(docHeader)}</div>
        <div class="de-mid">
          <div class="de-redact-row">
            <span class="de-redact-bar"></span>
            <span class="de-redact-lbl">${esc(redactedLabel)}</span>
          </div>
          <div class="title de-title-9">${titleHtml}</div>
        </div>
        <div class="de-foot-9">
          <div class="stamp fx-stamp de-stamp-flow">${esc(stamp)}</div>
          ${heroUrl ? `<div class="de-mini-photo-9"><div class="de-pin"></div><img src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}"></div>` : ''}
        </div>
      </div>`;
  }

  return `
    <div class="de-bg"></div>
    <div class="de-card-16">
      <div class="de-head">${esc(docHeader)}</div>
      <div class="de-mid">
        <div class="de-redact-row">
          <span class="de-redact-bar"></span>
          <span class="de-redact-lbl">${esc(redactedLabel)}</span>
        </div>
        <div class="title de-title-16">${titleHtml}</div>
      </div>
      <div class="stamp fx-stamp de-stamp-flow">${esc(stamp)}</div>
    </div>
    ${heroUrl ? `
      <div class="de-clip-16">
        <div class="de-pin"></div>
        <div class="de-clip-img"><img src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}"></div>
        <div class="de-clip-bar"></div>
      </div>` : ''}`;
}

function buildMapMystery(v, mode) {
  const mapUrl = v.heroImage ? relUrl(v.heroImage) : pathToFileURL(DEFAULT_MAP_PATH).href;
  const heroPos = v.heroPosition || (mode === '9x16' ? '66% 50%' : '50% 50%');
  const tag = mode === '9x16' ? (v.tag9 || v.tag || 'PETA SEJARAH') : (v.tag16 || v.tag || 'PETA SEJARAH');
  const titleHtml = titleBlock(v, 'hl');

  if (mode === '9x16') {
    const tp = v.targetPoint9 || { x: 600, y: 810, r: 160 };
    const rf = v.routeFrom9 || { x: 140, y: 1120 };
    const cx = Math.round((rf.x + tp.x) / 2 - 40);
    const cy = Math.round((rf.y + tp.y) / 2 + 40);
    return `
      <img class="mm-img" src="${mapUrl}" alt="" style="object-position:${esc(heroPos)}">
      <div class="mm-grad-9"></div>
      <svg class="full-svg" viewBox="0 0 1080 1920">
        <circle cx="${tp.x}" cy="${tp.y}" r="${tp.r || 160}" fill="rgba(217,70,50,0.22)" stroke="#D94632" stroke-width="9" stroke-dasharray="22 14"/>
        <path d="M ${rf.x} ${rf.y} Q ${cx} ${cy} ${tp.x} ${tp.y}" fill="none" stroke="#E2A83B" stroke-width="12" stroke-dasharray="24 14" stroke-linecap="round"/>
        <circle cx="${tp.x}" cy="${tp.y}" r="18" fill="#D94632" stroke="#F0ECE2" stroke-width="6"/>
      </svg>
      <div class="tag sf-tag-9">${esc(tag)}</div>
      <div class="title mm-title-9">${titleHtml}</div>`;
  }

  const tp = v.targetPoint16 || { x: 920, y: 360, r: 132 };
  const rf = v.routeFrom16 || { x: 400, y: 505 };
  const cx = Math.round((rf.x + tp.x) / 2);
  const cy = Math.round((rf.y + tp.y) / 2 + 52);
  return `
    <img class="mm-img" src="${mapUrl}" alt="" style="object-position:${esc(heroPos)}">
    <div class="mm-grad-16"></div>
    <svg class="full-svg" viewBox="0 0 1280 720">
      <circle cx="${tp.x}" cy="${tp.y}" r="${tp.r || 132}" fill="rgba(217,70,50,0.22)" stroke="#D94632" stroke-width="8" stroke-dasharray="20 12"/>
      <path d="M ${rf.x} ${rf.y} Q ${cx} ${cy} ${tp.x} ${tp.y}" fill="none" stroke="#E2A83B" stroke-width="11" stroke-dasharray="22 14" stroke-linecap="round"/>
      <circle cx="${tp.x}" cy="${tp.y}" r="16" fill="#D94632" stroke="#F0ECE2" stroke-width="5"/>
    </svg>
    <div class="tag sf-tag-16">${esc(tag)}</div>
    <div class="title mm-title-16">${titleHtml}</div>`;
}

function buildSpotlightRed(v, mode) {
  const heroUrl = relUrl(v.heroImage);
  const heroPos = v.heroPosition || '50% 45%';
  const titleHtml = titleBlock(v, 'hl-red');

  if (mode === '9x16') {
    const sp = v.spotPoint9 || { x: 560, y: 790, r: 195 };
    const r = sp.r || 195;
    const ax1 = Math.max(120, Math.min(960, sp.x - 40));
    const ay1 = Math.min(1100, sp.y + r + 115);
    const ax2 = sp.x - 8;
    const ay2 = sp.y + r + 18;
    return `
      <img class="sr-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
      <svg class="full-svg" viewBox="0 0 1080 1920">
        <defs>
          <mask id="m-spot-9">
            <rect width="1080" height="1920" fill="white"/>
            <circle cx="${sp.x}" cy="${sp.y}" r="${r}" fill="black"/>
          </mask>
        </defs>
        <rect width="1080" height="1920" fill="rgba(5,8,14,0.82)" mask="url(#m-spot-9)"/>
        <circle cx="${sp.x}" cy="${sp.y}" r="${r + 8}" fill="none" stroke="#D94632" stroke-width="18" filter="url(#f-th-rough)"/>
        <path d="M ${ax1} ${ay1} Q ${ax1 + 10} ${Math.round((ay1 + ay2) / 2)} ${ax2} ${ay2}" fill="none" stroke="#D94632" stroke-width="14" stroke-linecap="round"/>
        <path d="M ${ax2 - 28} ${ay2 + 32} L ${ax2} ${ay2} L ${ax2 + 32} ${ay2 + 28}" fill="none" stroke="#D94632" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div class="title sr-title-9">${titleHtml}</div>`;
  }

  const sp = v.spotPoint16 || { x: 890, y: 340, r: 168 };
  const r = sp.r || 168;
  const ax1 = Math.max(460, sp.x - r - 185);
  const ay1 = Math.min(540, sp.y + 115);
  const ax2 = sp.x - r - 22;
  const ay2 = sp.y + 34;
  return `
    <img class="sr-img" src="${heroUrl}" alt="" style="object-position:${esc(heroPos)}">
    <svg class="full-svg" viewBox="0 0 1280 720">
      <defs>
        <mask id="m-spot-16">
          <rect width="1280" height="720" fill="white"/>
          <circle cx="${sp.x}" cy="${sp.y}" r="${r}" fill="black"/>
        </mask>
      </defs>
      <rect width="1280" height="720" fill="rgba(5,8,14,0.80)" mask="url(#m-spot-16)"/>
      <circle cx="${sp.x}" cy="${sp.y}" r="${r + 8}" fill="none" stroke="#D94632" stroke-width="16" filter="url(#f-th-rough)"/>
      <path d="M ${ax1} ${ay1} Q ${Math.round((ax1 + ax2) / 2)} ${ay1 - 16} ${ax2} ${ay2}" fill="none" stroke="#D94632" stroke-width="13" stroke-linecap="round"/>
      <path d="M ${ax2 - 36} ${ay2 - 14} L ${ax2} ${ay2} L ${ax2 - 22} ${ay2 + 34}" fill="none" stroke="#D94632" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <div class="title sr-title-16">${titleHtml}</div>`;
}

function buildHtml(v, mode) {
  const layout = v.layout || 'split-focus';
  let inner = '';

  if (layout === 'custom') {
    const rawHtml = mode === '9x16' ? (v.customHtml9 ?? v.customHtml) : (v.customHtml16 ?? v.customHtml);
    if (!rawHtml) {
      throw new Error(`Layout "custom" (${mode}) wajib mengisi customHtml${mode === '9x16' ? '9' : '16'} atau customFile${mode === '9x16' ? '9' : '16'}.`);
    }
    inner = resolveTokens(rawHtml, v);
  } else if (layout === 'full-hero') {
    inner = buildFullHero(v, mode);
  } else if (layout === 'split-focus') {
    inner = buildSplitFocus(v, mode);
  } else if (layout === 'versus-clash') {
    inner = buildVersusClash(v, mode);
  } else if (layout === 'portrait-stat') {
    inner = buildPortraitStat(v, mode);
  } else if (layout === 'doc-evidence') {
    inner = buildDocEvidence(v, mode);
  } else if (layout === 'map-mystery') {
    inner = buildMapMystery(v, mode);
  } else if (layout === 'spotlight-red') {
    inner = buildSpotlightRed(v, mode);
  } else {
    throw new Error(`Layout tidak dikenal: "${layout}". Pilihan valid: ${[...VALID_LAYOUTS].join(', ')}`);
  }

  const rootCls = mode === '9x16' ? 't9' : 't16';
  const extraCss = v.customCss ? `\n${v.customCss}\n` : '';

  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0D1117;overflow:hidden;font-family:"Barlow Condensed",sans-serif;color:#F0ECE2}
    .t16{position:relative;width:1280px;height:720px;overflow:hidden;background:#0D1117}
    .t9{position:relative;width:1080px;height:1920px;overflow:hidden;background:#0D1117}
    .grain{position:absolute;inset:0;pointer-events:none;z-index:40;opacity:.14;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E")}
    .full-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10}
    .fx-stamp{filter:url(#f-th-stamp)}

    /* Komponen Bersama Midnight Archival */
    .tag{position:absolute;z-index:20;font-family:"IBM Plex Mono",monospace;font-weight:700;letter-spacing:.12em;text-transform:uppercase;background:#D94632;color:#F0ECE2;box-shadow:0 8px 24px rgba(217,70,50,.38);white-space:nowrap}
    .tag-amber{background:#E2A83B;color:#0D1117;box-shadow:0 8px 24px rgba(226,168,59,.34)}
    .title{position:absolute;z-index:20;font-weight:900;line-height:.88;letter-spacing:-.015em;text-transform:uppercase;text-shadow:0 10px 36px rgba(0,0,0,.92)}
    .hl{display:inline-block;background:#E2A83B;color:#0D1117;padding:4px 20px 8px;margin-top:8px;text-shadow:none;box-shadow:0 12px 32px rgba(0,0,0,.6)}
    .hl-red{display:inline-block;background:#D94632;color:#F0ECE2;padding:4px 20px 8px;margin-top:8px;text-shadow:none;box-shadow:0 12px 32px rgba(0,0,0,.6)}
    .stamp{position:absolute;z-index:20;border:6px solid #D94632;color:#D94632;background:rgba(13,17,23,.90);font-weight:900;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-3deg);box-shadow:0 10px 28px rgba(0,0,0,.65);white-space:nowrap;line-height:1}

    /* 00. FULL HERO (FULL-BLEED BERSIH TANPA BRACKET) */
    .fh-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.12) saturate(1.04) brightness(.88)}
    .fh-grad-16{position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,11,16,.94) 0%,rgba(8,11,16,.66) 44%,rgba(8,11,16,.14) 76%,rgba(8,11,16,.38) 100%),linear-gradient(180deg,rgba(8,11,16,.32) 0%,transparent 35%,rgba(8,11,16,.70) 100%)}
    .fh-tag-16{left:56px;top:52px;font-size:26px;padding:8px 18px}
    .fh-title-16{left:56px;top:138px;font-size:140px;line-height:.88}
    .fh-stamp-16{left:58px;bottom:48px;font-size:44px;padding:10px 22px}
    .fh-grad-9{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,11,16,.84) 0%,rgba(8,11,16,.14) 26%,rgba(8,11,16,.12) 48%,rgba(8,11,16,.86) 70%,rgba(8,11,16,.96) 100%)}
    .fh-tag-9{left:50%;top:412px;transform:translateX(-50%);font-size:34px;padding:12px 28px}
    .fh-title-9{left:60px;right:60px;top:990px;text-align:center;font-size:144px;line-height:.88}
    .fh-stamp-9{left:50%;top:1430px;transform:translateX(-50%) rotate(-3deg);border-width:7px;font-size:50px;padding:12px 28px}

    /* 01. SPLIT FOCUS */
    .sf-bg-left{position:absolute;left:0;top:0;width:54%;height:100%;object-fit:cover;object-position:50% 35%;filter:brightness(.34) contrast(1.16) saturate(.55)}
    .sf-bg-right{position:absolute;right:0;top:0;width:56%;height:100%;object-fit:cover;mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 100%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 100%);filter:contrast(1.14) saturate(1.08)}
    .sf-grad-16{position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,17,23,.94) 0%,rgba(21,29,40,.78) 44%,rgba(13,17,23,.14) 76%,rgba(13,17,23,.42) 100%),radial-gradient(65% 85% at 74% 46%,transparent 35%,rgba(4,7,12,.64) 100%)}
    .sf-tag-16{left:56px;top:50px;font-size:26px;padding:8px 18px}
    .sf-title-16{left:56px;top:126px;font-size:136px}
    .sf-stamp-16{left:58px;bottom:48px;font-size:44px;padding:10px 22px}
    .sf-bracket{position:absolute;z-index:15}
    .sf-bg-top{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.14) saturate(1.06) brightness(.84)}
    .sf-grad-9{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,23,.86) 0%,rgba(13,17,23,.28) 24%,rgba(13,17,23,.16) 48%,rgba(13,17,23,.88) 74%,rgba(13,17,23,.96) 100%)}
    .sf-tag-9{left:50%;top:402px;transform:translateX(-50%);font-size:34px;padding:12px 28px}
    .sf-title-9{left:60px;right:60px;top:1010px;text-align:center;font-size:136px;line-height:.90}
    .sf-stamp-9{left:50%;top:1442px;transform:translateX(-50%) rotate(-3deg);border-width:7px;font-size:52px;padding:12px 30px}

    /* 02. VERSUS CLASH */
    .vc-left-16{position:absolute;inset:0;clip-path:polygon(0 0,54% 0,46% 100%,0 100%)}
    .vc-right-16{position:absolute;inset:0;clip-path:polygon(54% 0,100% 0,100% 100%,46% 100%)}
    .vc-left-16 img,.vc-right-16 img,.vc-top-9 img,.vc-bot-9 img{width:100%;height:100%;object-fit:cover;filter:contrast(1.15) brightness(.78)}
    .vc-tint-red{position:absolute;inset:0;background:linear-gradient(135deg,rgba(217,70,50,.48) 0%,rgba(13,17,23,.52) 90%)}
    .vc-tint-amber{position:absolute;inset:0;background:linear-gradient(225deg,rgba(226,168,59,.42) 0%,rgba(13,17,23,.54) 90%)}
    .vc-bot-fade-16{position:absolute;left:0;right:0;bottom:0;height:260px;z-index:8;background:linear-gradient(180deg,transparent 0%,rgba(10,14,20,.94) 85%)}
    .vc-ltag-16{left:46px;top:42px;font-size:28px;padding:10px 20px}
    .vc-rtag-16{right:46px;top:42px;font-size:28px;padding:10px 20px}
    .vc-emblem{position:absolute;z-index:22;background:#0D1117;border:6px solid #F0ECE2;color:#F0ECE2;font-weight:900;letter-spacing:.06em;box-shadow:0 14px 36px rgba(0,0,0,.78);transform:translate(-50%,-50%)}
    .vc-emblem-16{left:50%;top:43%;font-size:74px;padding:10px 30px}
    .vc-title-16{left:48px;right:260px;bottom:42px;text-align:left;font-size:98px;line-height:.94}
    .vc-top-9{position:absolute;left:0;right:0;top:0;height:50%;overflow:hidden}
    .vc-bot-9{position:absolute;left:0;right:0;top:50%;height:50%;overflow:hidden}
    .vc-bar-9{position:absolute;left:0;right:0;top:50%;height:10px;background:#F0ECE2;z-index:12;transform:translateY(-50%)}
    .vc-emblem-9{left:50%;top:50%;font-size:84px;padding:12px 36px}
    .vc-ltag-9{left:64px;top:416px;font-size:34px;padding:12px 26px}
    .vc-rtag-9{left:64px;top:1052px;font-size:34px;padding:12px 26px}
    .vc-title-9{left:60px;right:60px;top:1170px;text-align:center;font-size:116px;line-height:.94}

    /* 03. PORTRAIT & GIANT STAT */
    .ps-bg{position:absolute;inset:0;background:radial-gradient(70% 65% at 72% 45%,rgba(226,168,59,.10),transparent 70%),linear-gradient(148deg,#0D1117 0%,#151D28 55%,#090D12 100%)}
    .ps-left-16{position:absolute;left:0;top:0;bottom:0;width:540px;border-right:10px solid #E2A83B;overflow:hidden;background:#0B1017}
    .ps-left-16 img,.ps-frame-9 img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.22) sepia(.26) brightness(.90)}
    .ps-vignette{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,23,.18) 0%,rgba(13,17,23,.10) 58%,rgba(13,17,23,.90) 100%)}
    .ps-name-16{position:absolute;left:32px;bottom:34px;right:32px;padding:10px 18px;background:rgba(13,17,23,.90);border-left:6px solid #E2A83B;font-family:"IBM Plex Mono",monospace;font-size:24px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
    .ps-right-16{position:absolute;left:592px;right:56px;top:56px;bottom:86px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:18px;z-index:20}
    .ps-tag-flow{position:relative;font-size:26px;padding:8px 18px}
    .ps-stat-16{font-size:184px;font-weight:900;line-height:.84;color:#E2A83B;letter-spacing:-.025em;text-shadow:0 12px 34px rgba(0,0,0,.85)}
    .ps-title-16{position:relative;font-size:102px;line-height:.92}
    .ps-frame-9{position:absolute;left:110px;right:110px;top:412px;height:520px;border:6px solid rgba(226,168,59,.8);overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.7)}
    .ps-name-9{position:absolute;left:28px;bottom:24px;padding:10px 20px;background:rgba(13,17,23,.90);border-left:6px solid #E2A83B;font-family:"IBM Plex Mono",monospace;font-size:28px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
    .ps-copy-9{position:absolute;left:60px;right:60px;top:978px;text-align:center;z-index:20}
    .ps-stat-9{font-size:186px;font-weight:900;line-height:.86;color:#E2A83B;letter-spacing:-.02em;text-shadow:0 14px 36px rgba(0,0,0,.9)}
    .ps-title-9{position:relative;font-size:112px;line-height:.92;margin-top:16px}
    .psf-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.22) sepia(.22) brightness(.86)}
    .psf-grad-9{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,11,16,.58) 0%,rgba(8,11,16,.10) 24%,rgba(8,11,16,.18) 46%,rgba(8,11,16,.88) 64%,rgba(8,11,16,.97) 100%)}
    .psf-name-9{position:absolute;left:64px;top:920px;z-index:20;padding:10px 22px;background:rgba(13,17,23,.90);border-left:8px solid #E2A83B;font-family:"IBM Plex Mono",monospace;font-size:32px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
    .psf-copy-9{position:absolute;left:64px;right:64px;top:1000px;z-index:20;text-align:left}
    .psf-stat-9{font-size:196px;font-weight:900;line-height:.84;color:#E2A83B;letter-spacing:-.025em;text-shadow:0 12px 36px rgba(0,0,0,.92)}
    .psf-title-9{position:relative;font-size:112px;line-height:.90;margin-top:16px}

    /* 04. DOC EVIDENCE */
    .de-bg{position:absolute;inset:0;background:radial-gradient(60% 60% at 30% 30%,rgba(226,168,59,.09),transparent 70%),linear-gradient(145deg,#0B0F15 0%,#151D28 60%,#080B10 100%)}
    .de-card-16{position:absolute;left:56px;top:56px;width:825px;height:600px;padding:34px 44px;background:#1A222F;border:4px solid rgba(240,236,226,.24);border-top:14px solid #E2A83B;transform:rotate(-1.8deg);display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 26px 64px rgba(0,0,0,.78);z-index:12}
    .de-head{font-family:"IBM Plex Mono",monospace;font-size:24px;font-weight:700;letter-spacing:.10em;color:#E2A83B;border-bottom:2px solid rgba(240,236,226,.18);padding-bottom:14px;text-transform:uppercase}
    .de-mid{display:flex;flex-direction:column;gap:22px}
    .de-redact-row{display:flex;align-items:center;gap:18px}
    .de-redact-bar{display:inline-block;width:280px;height:34px;background:#070A0E;border:3px solid rgba(217,70,50,.85)}
    .de-redact-lbl{font-family:"IBM Plex Mono",monospace;font-size:22px;font-weight:600;color:#B8C0CC;letter-spacing:.08em}
    .de-title-16{position:relative;font-size:106px;line-height:.90}
    .de-stamp-flow{position:relative;align-self:flex-start;font-size:44px;padding:10px 24px}
    .de-clip-16{position:absolute;right:44px;top:76px;width:392px;height:472px;padding:24px 18px 18px;background:#131A24;border:4px solid rgba(240,236,226,.34);transform:rotate(3deg);display:flex;flex-direction:column;justify-content:space-between;gap:14px;box-shadow:0 24px 56px rgba(0,0,0,.78);z-index:16}
    .de-pin{width:24px;height:24px;border-radius:50%;background:#D94632;border:3px solid #F0ECE2;margin:0 auto;flex-shrink:0}
    .de-clip-img{flex:1;overflow:hidden;border:2px solid rgba(240,236,226,.2)}
    .de-clip-img img,.de-mini-photo-9 img{width:100%;height:100%;object-fit:cover;filter:contrast(1.12) saturate(.92)}
    .de-clip-bar{height:10px;background:#E2A83B;flex-shrink:0}
    .de-card-9{position:absolute;left:70px;right:70px;top:418px;height:1070px;padding:44px 48px;background:#1A222F;border:5px solid rgba(240,236,226,.24);border-top:16px solid #E2A83B;transform:rotate(-1.3deg);display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 28px 70px rgba(0,0,0,.8);z-index:12}
    .de-title-9{position:relative;font-size:122px;line-height:.90}
    .de-foot-9{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
    .de-mini-photo-9{width:280px;height:240px;padding:14px;background:#111722;border:4px solid rgba(240,236,226,.34);display:flex;flex-direction:column;gap:8px;transform:rotate(3deg);flex-shrink:0}
    .de-mini-photo-9 img{flex:1;min-height:0}
    .def-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.12) saturate(.65) brightness(.44)}
    .def-grad-9{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,11,16,.82) 0%,rgba(8,11,16,.52) 48%,rgba(8,11,16,.92) 100%)}
    .def-card-9{position:absolute;left:64px;right:64px;top:430px;height:1050px;padding:44px 48px;background:rgba(18,24,34,.88);border:4px solid rgba(240,236,226,.24);border-top:14px solid #E2A83B;transform:rotate(-1deg);display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 28px 70px rgba(0,0,0,.78);z-index:12}

    /* 05. MAP MYSTERY */
    .mm-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.12) brightness(.86)}
    .mm-grad-16{position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,17,23,.94) 0%,rgba(13,17,23,.56) 44%,rgba(13,17,23,.08) 76%)}
    .mm-title-16{left:56px;top:148px;font-size:126px;line-height:.90}
    .mm-grad-9{position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,17,23,.92) 0%,rgba(13,17,23,.22) 34%,rgba(13,17,23,.24) 56%,rgba(13,17,23,.94) 80%)}
    .mm-title-9{left:60px;right:60px;top:1130px;text-align:center;font-size:130px;line-height:.90}

    /* 06. SPOTLIGHT RED */
    .sr-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.14) saturate(1.06)}
    .sr-title-16{left:56px;top:155px;font-size:132px;line-height:.88}
    .sr-title-9{left:60px;right:60px;top:1145px;text-align:center;font-size:136px;line-height:.90}

    /* Overlay Panduan QA (--safezone) */
    .sz-yt-dur{position:absolute;right:20px;bottom:20px;z-index:99;padding:8px 16px;background:rgba(0,0,0,.90);border:3px dashed #D94632;color:#F0ECE2;font-family:"IBM Plex Mono",monospace;font-size:22px;font-weight:700;pointer-events:none}
    .sz-crop-9{position:absolute;left:0;right:0;top:380px;bottom:380px;z-index:99;border-top:4px dashed #E2A83B;border-bottom:4px dashed #E2A83B;pointer-events:none}
    .sz-crop-9::before{content:"ZONA AMAN CROP 1:1 / 4:5 (y: 380..1540)";position:absolute;top:-44px;left:24px;padding:6px 14px;background:rgba(13,17,23,.92);color:#E2A83B;font-family:"IBM Plex Mono",monospace;font-size:22px;font-weight:700}
    ${extraCss}
  </style></head><body>
    <svg width="0" height="0" style="position:fixed;pointer-events:none" aria-hidden="true">
      <defs>
        <filter id="f-th-stamp" x="-10%" y="-15%" width="120%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="14" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
        <filter id="f-th-rough" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="turbulence" baseFrequency="0.045" numOctaves="2" seed="9" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5.5" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
    </svg>
    <div class="${rootCls}">${inner}<div class="grain"></div>${safezoneHtml(mode)}</div>
  </body></html>`;
}

/* =========================================================================
   Normalisasi Jobs (Single Config & Multi-Variant A/B)
   ========================================================================= */
const { variants, ...sharedBase } = rootCfg;
const baseWithoutOutputs = { ...sharedBase };
delete baseWithoutOutputs.out16;
delete baseWithoutOutputs.out9;
delete baseWithoutOutputs.customHtml;
delete baseWithoutOutputs.customHtml16;
delete baseWithoutOutputs.customHtml9;
delete baseWithoutOutputs.customFile16;
delete baseWithoutOutputs.customFile9;

const variantList = Array.isArray(variants) && variants.length > 0
  ? variants.map(item => ({ ...baseWithoutOutputs, ...item }))
  : [rootCfg];

const jobs = [];
for (let idx = 0; idx < variantList.length; idx++) {
  const v = variantList[idx];
  const layout = v.layout || 'split-focus';
  if (!VALID_LAYOUTS.has(layout)) {
    throw new Error(`Variant #${idx + 1}: layout "${layout}" tidak valid. Pilihan: ${[...VALID_LAYOUTS].join(', ')}`);
  }
  if (v.out16) jobs.push({ idx, v, layout, mode: '16x9', w: 1280, h: 720, out: relPath(v.out16) });
  if (v.out9) jobs.push({ idx, v, layout, mode: '9x16', w: 1080, h: 1920, out: relPath(v.out9) });
}

if (jobs.length === 0) {
  throw new Error('Tidak ada target output (out16 atau out9) di thumb.json.');
}

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'bm-thumb-'));
const cdp = await launchCdp({ width: 1280, height: 720, gpu: false });
try {
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    await mkdir(path.dirname(job.out), { recursive: true });

    const customFile = job.layout === 'custom'
      ? (job.mode === '9x16' ? job.v.customFile9 : job.v.customFile16)
      : null;

    let targetUrl;
    if (customFile) {
      targetUrl = relUrl(customFile);
    } else {
      const tmpHtml = path.join(tmpDir, `thumb-${i}-${job.mode}.html`);
      await writeFile(tmpHtml, buildHtml(job.v, job.mode), 'utf8');
      targetUrl = pathToFileURL(tmpHtml).href;
    }

    await cdp.setViewport(job.w, job.h);
    await cdp.navigate(targetUrl);

    for (let t = 0; t < 60; t++) {
      const ok = await cdp.evalJs(
        `document.fonts.status === 'loaded' && [...document.images].every(im => im.complete && im.naturalWidth > 0)`
      );
      if (ok) break;
      await new Promise(r => setTimeout(r, 150));
    }

    if (customFile && showSafezone) {
      const szCss = job.mode === '9x16'
        ? 'position:fixed;left:0;right:0;top:380px;bottom:380px;z-index:9999;border-top:4px dashed #E2A83B;border-bottom:4px dashed #E2A83B;pointer-events:none'
        : 'position:fixed;right:20px;bottom:20px;z-index:9999;padding:8px 16px;background:rgba(0,0,0,.90);border:3px dashed #D94632;color:#F0ECE2;font:700 22px monospace;pointer-events:none';
      const szText = job.mode === '9x16' ? '' : '08:42 · YT';
      await cdp.evalJs(`(() => { const d = document.createElement('div'); d.style.cssText = ${JSON.stringify(szCss)}; d.textContent = ${JSON.stringify(szText)}; document.body.appendChild(d); })()`);
    }

    const brokenImgs = await cdp.evalJs(
      `JSON.stringify([...document.images].filter(im => !im.complete || im.naturalWidth === 0).map(im => im.src))`
    );
    if (brokenImgs && brokenImgs !== '[]') {
      console.warn(`WARN gambar gagal muat (${job.layout} ${job.mode}): ${brokenImgs}`);
    }

    await new Promise(r => setTimeout(r, 120));
    const buf = await cdp.screenshotPng();
    await writeFile(job.out, buf);
    console.log(`THUMB_OK [${job.layout}] (${job.mode} ${job.w}x${job.h}${showSafezone ? ' +safezone' : ''}) -> ${job.out}`);
  }

  if (cdp.errors.length > 0) {
    console.warn('WARN console errors:', JSON.stringify(cdp.errors));
  }
} finally {
  await cdp.close();
  await rm(tmpDir, { recursive: true, force: true });
}

/* =========================================================================
   Wikimedia Commons helper (wikimedia.mjs)
   Wikimedia membalas HTTP 429 untuk unduhan file original massal dan meminta
   klien memakai thumbnail berukuran standar. 1920px cukup untuk 1080x1920.
   ========================================================================= */
const COMMONS_ORIG = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/;

export function toWikimediaThumb(url, { width = 1920, originalWidth = 0 } = {}) {
  const clean = String(url || '').split(/[?#]/)[0];
  const m = COMMONS_ORIG.exec(clean);
  if (!m) return url;
  if (originalWidth && originalWidth <= width) return clean;
  const [, base, a, ab, name] = m;
  return `${base}/thumb/${a}/${ab}/${name}/${width}px-${name}`;
}

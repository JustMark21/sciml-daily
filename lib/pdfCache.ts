'use client';

const PDF_CACHE_NAME = 'sciml-pdf-cache-v1';

/**
 * Client-side PDF offline store, built on the Cache API rather than the
 * generic next-pwa runtime-caching list. We need it separate because:
 *   1. We want an explicit "is this arXiv id available offline" boolean for
 *      the UI checkmark, not just an SW cache hit.
 *   2. Downloads are triggered proactively (on Detail View mount), not
 *      lazily on first request.
 */

function supportsCacheApi(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

export async function isPdfCached(pdfUrl: string): Promise<boolean> {
  if (!supportsCacheApi()) return false;
  const cache = await caches.open(PDF_CACHE_NAME);
  const match = await cache.match(pdfUrl);
  return !!match;
}

/**
 * Fetches the PDF and stores it in the Cache API so it is servable byte-for-byte
 * while offline (airplane mode), including by an <iframe>/<embed> pointed at
 * the same URL once a fetch handler serves from cache — see public/sw-pdf.js
 * note in README. Safe to call repeatedly; it's a no-op if already cached.
 */
export async function downloadPdfForOffline(
  pdfUrl: string,
  onStatusChange?: (status: 'downloading' | 'done' | 'error') => void
): Promise<void> {
  if (!supportsCacheApi()) return;

  const cache = await caches.open(PDF_CACHE_NAME);
  const existing = await cache.match(pdfUrl);
  if (existing) {
    onStatusChange?.('done');
    return;
  }

  onStatusChange?.('downloading');
  try {
    const response = await fetch(pdfUrl, { mode: 'cors' });
    if (!response.ok) throw new Error(`PDF fetch failed: ${response.status}`);
    await cache.put(pdfUrl, response.clone());
    onStatusChange?.('done');
  } catch (err) {
    console.warn('PDF offline download failed', err);
    onStatusChange?.('error');
  }
}

/**
 * Returns a local blob: URL for the cached PDF, suitable for an <iframe> or
 * <embed> src so the viewer renders entirely offline. Returns null if the
 * PDF isn't cached yet.
 */
export async function getOfflinePdfObjectUrl(pdfUrl: string): Promise<string | null> {
  if (!supportsCacheApi()) return null;
  const cache = await caches.open(PDF_CACHE_NAME);
  const match = await cache.match(pdfUrl);
  if (!match) return null;
  const blob = await match.blob();
  return URL.createObjectURL(blob);
}

export async function deleteCachedPdf(pdfUrl: string): Promise<void> {
  if (!supportsCacheApi()) return;
  const cache = await caches.open(PDF_CACHE_NAME);
  await cache.delete(pdfUrl);
}

'use client';

import { useEffect, useState } from 'react';
import {
  downloadPdfForOffline,
  getOfflinePdfObjectUrl,
  isPdfCached,
} from '@/lib/pdfCache';

type DownloadStatus = 'checking' | 'downloading' | 'done' | 'error';

export default function PdfViewer({ pdfUrl, absUrl }: { pdfUrl: string; absUrl: string }) {
  const [status, setStatus] = useState<DownloadStatus>('checking');
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    async function run() {
      const cached = await isPdfCached(pdfUrl);
      if (cancelled) return;

      if (!cached) {
        await downloadPdfForOffline(pdfUrl, (s) => !cancelled && setStatus(s));
      } else {
        setStatus('done');
      }

      const url = await getOfflinePdfObjectUrl(pdfUrl);
      if (!cancelled && url) {
        createdUrl = url;
        setObjectUrl(url);
      }
    }

    run();

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [pdfUrl]);

  // The offline blob is preferred everywhere it's available (works in
  // airplane mode); until it's ready, every action below transparently
  // falls back to the live arXiv URL instead of blocking on the download.
  const filename = `${pdfUrl.split('/').pop()?.replace(/\.pdf$/, '') || 'paper'}.pdf`;
  const downloadHref = objectUrl ?? pdfUrl;
  const fullscreenHref = objectUrl ?? pdfUrl;

  return (
    <div className="border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="font-mono text-xs text-muted">PDF</span>
        <StatusBadge status={status} />
      </div>

      {/* Primary actions — iOS Safari handles multi-page PDFs correctly on
          its own once handed the file directly, so these are the reliable
          path rather than the embedded preview below. */}
      <div className="grid grid-cols-2 gap-2 p-3">
        <a
          href={downloadHref}
          download={filename}
          className="border-2 border-accent bg-accent/10 py-3 text-center font-mono text-xs font-bold text-accent active:bg-accent/20"
        >
          ⬇ DOWNLOAD PDF
        </a>
        <a
          href={fullscreenHref}
          target="_blank"
          rel="noreferrer"
          className="border-2 border-border py-3 text-center font-mono text-xs font-bold text-white active:border-accent active:text-accent"
        >
          ⤢ OPEN FULLSCREEN
        </a>
      </div>
      {!objectUrl && (
        <p className="px-3 pb-2 font-mono text-[10px] text-muted">
          Offline copy not ready yet — these open the live arXiv PDF instead.
        </p>
      )}

      {/* Secondary: inline preview. Given its own scroll context (not the
          page's) and no fixed pixel height, so it can scroll through all
          pages instead of clipping to the first one. */}
      {objectUrl ? (
        <div className="pdf-scroll-container h-[60vh] max-h-[720px] min-h-[320px] w-full border-t border-border">
          <iframe src={objectUrl} title="Paper PDF preview" className="h-full w-full bg-white" />
        </div>
      ) : (
        <div className="flex h-32 flex-col items-center justify-center gap-2 border-t border-border px-4 text-center">
          <p className="text-xs text-muted">
            {status === 'error'
              ? 'Could not cache PDF for offline use (network or CORS restriction).'
              : 'Preparing offline copy…'}
          </p>
          <a href={absUrl} target="_blank" rel="noreferrer" className="text-xs text-accent underline">
            View abstract page on arxiv.org
          </a>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: DownloadStatus }) {
  const map: Record<DownloadStatus, { label: string; className: string }> = {
    checking: { label: 'CHECKING…', className: 'text-muted' },
    downloading: { label: 'DOWNLOADING…', className: 'text-muted animate-pulse' },
    done: { label: '✓ AVAILABLE OFFLINE', className: 'text-accent' },
    error: { label: '✕ OFFLINE UNAVAILABLE', className: 'text-danger' },
  };
  const { label, className } = map[status];
  return <span className={`font-mono text-[11px] ${className}`}>{label}</span>;
}

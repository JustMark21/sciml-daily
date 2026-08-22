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

  return (
    <div className="border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="font-mono text-xs text-muted">PDF</span>
        <StatusBadge status={status} />
      </div>

      {objectUrl ? (
        <iframe
          src={objectUrl}
          title="Paper PDF"
          className="h-[70vh] w-full bg-white"
        />
      ) : (
        <div className="flex h-40 flex-col items-center justify-center gap-2 px-4 text-center">
          <p className="text-xs text-muted">
            {status === 'error'
              ? 'Could not cache PDF for offline use (network or CORS restriction).'
              : 'Preparing offline copy…'}
          </p>
          <a
            href={absUrl}
            target="_blank"
            rel="noreferrer"
            className="border border-border px-3 py-1 text-xs text-accent"
          >
            OPEN ON ARXIV.ORG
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

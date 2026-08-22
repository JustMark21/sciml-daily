'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFeedStore } from '@/lib/feedStore';
import { useStreakStore } from '@/lib/store';
import PdfViewer from '@/components/PdfViewer';
import type { Paper } from '@/lib/papers';

export default function PaperDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { papers, status, loadFeed, getPaper } = useFeedStore();
  const markAsRead = useStreakStore((s) => s.markAsRead);
  const isCompletedToday = useStreakStore((s) => s.isCompletedToday());
  const readPaperIds = useStreakStore((s) => s.readPaperIds);

  const [paper, setPaper] = useState<Paper | undefined>(() => getPaper(params.id));

  useEffect(() => {
    if (!paper && status === 'idle') loadFeed();
  }, [paper, status, loadFeed]);

  useEffect(() => {
    if (!paper) setPaper(getPaper(params.id));
  }, [papers, params.id, paper, getPaper]);

  const alreadyReadThisPaper = readPaperIds.includes(params.id);

  if (!paper) {
    return (
      <div className="px-4">
        {status === 'loading' || status === 'idle' ? (
          <p className="text-sm text-muted">Loading paper…</p>
        ) : (
          <p className="text-sm text-danger">Paper not found in current feed.</p>
        )}
        <button onClick={() => router.push('/')} className="mt-3 text-xs text-accent underline">
          ← Back to feed
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4">
      <button onClick={() => router.back()} className="text-xs text-muted">
        ← BACK
      </button>

      <div>
        <span className="border border-accentDim px-1.5 py-0.5 font-mono text-[10px] text-accent">
          {paper.primaryCategory}
        </span>
        <h1 className="mt-2 text-xl font-bold leading-tight">{paper.title}</h1>
        <p className="mt-2 text-xs text-muted">{paper.authors.join(', ')}</p>
        <p className="mt-1 font-mono text-[11px] text-accent">
          {paper.citationCount} citations · arXiv:{paper.arxivId}
        </p>
      </div>

      <div className="border border-border bg-surface p-4">
        <h2 className="mb-2 font-mono text-xs text-muted">ABSTRACT</h2>
        <p className="text-sm leading-relaxed text-white/90">{paper.abstract}</p>
      </div>

      <PdfViewer pdfUrl={paper.pdfUrl} absUrl={paper.absUrl} />

      <button
        onClick={() => markAsRead(paper.arxivId)}
        disabled={isCompletedToday && alreadyReadThisPaper}
        className="w-full border-2 border-accent bg-accent/10 py-4 font-mono text-sm font-bold text-accent disabled:border-border disabled:bg-transparent disabled:text-muted"
      >
        {isCompletedToday && alreadyReadThisPaper
          ? '✓ MVA COMPLETE — SEE YOU TOMORROW'
          : isCompletedToday
            ? 'MARK AS READ (ADD TO TODAY)'
            : 'MARK AS READ (MVA COMPLETE)'}
      </button>
    </div>
  );
}

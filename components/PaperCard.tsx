'use client';

import Link from 'next/link';
import type { Paper } from '@/lib/papers';
import { useStreakStore } from '@/lib/store';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PaperCard({ paper }: { paper: Paper }) {
  const isRead = useStreakStore((s) => s.readPaperIds.includes(paper.arxivId));

  return (
    <Link
      href={`/paper/${paper.arxivId}`}
      className="block border border-border bg-surface p-4 active:border-accent"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="border border-accentDim px-1.5 py-0.5 font-mono text-[10px] text-accent">
          {paper.primaryCategory}
        </span>
        {isRead && <span className="font-mono text-xs text-accent">✓ READ</span>}
      </div>

      <h2 className="mb-2 text-sm font-bold leading-snug text-white">{paper.title}</h2>

      <p className="mb-3 truncate text-xs text-muted">{paper.authors.join(', ')}</p>

      <div className="flex items-center justify-between font-mono text-[11px] text-muted">
        <span>{formatDate(paper.published)}</span>
        <span className="font-bold text-accent">
          {paper.citationCount} {paper.citationCount === 1 ? 'CITATION' : 'CITATIONS'}
        </span>
      </div>
    </Link>
  );
}

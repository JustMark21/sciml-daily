'use client';

import { useEffect } from 'react';
import { useFeedStore } from '@/lib/feedStore';
import { useStreakStore } from '@/lib/store';
import PaperCard from '@/components/PaperCard';

export default function FeedPage() {
  const { papers, status, error, loadFeed } = useFeedStore();
  const checkStreakValidity = useStreakStore((s) => s.checkStreakValidity);

  useEffect(() => {
    loadFeed();
    checkStreakValidity();
  }, [loadFeed, checkStreakValidity]);

  return (
    <div className="px-4">
      <div className="mb-4">
        <h1 className="text-lg font-bold">Today&apos;s Feed</h1>
        <p className="text-xs text-muted">
          Ranked by citations · physics-informed, neural ODEs, differentiable programming, distributed training
        </p>
      </div>

      {status === 'loading' && (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse border border-border bg-surface" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="border border-danger p-4 text-sm text-danger">
          Failed to load feed: {error}
          <button
            onClick={() => loadFeed(true)}
            className="mt-2 block border border-danger px-3 py-1 text-xs"
          >
            RETRY
          </button>
        </div>
      )}

      {status === 'ready' && (
        <div className="space-y-3">
          {papers.map((paper) => (
            <PaperCard key={paper.arxivId} paper={paper} />
          ))}
        </div>
      )}
    </div>
  );
}

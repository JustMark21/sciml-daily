'use client';

import { create } from 'zustand';
import type { Paper } from './papers';

interface FeedState {
  papers: Paper[];
  fetchedAt: string | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  loadFeed: (force?: boolean) => Promise<void>;
  getPaper: (arxivId: string) => Paper | undefined;
}

/**
 * In-memory (non-persisted) cache of the ranked feed, shared between the
 * Feed view and the Detail view so navigating into a paper doesn't refetch
 * /api/feed. Persistence isn't needed here — the feed is cheap to refetch
 * and next-pwa's runtime caching already covers the underlying API calls
 * for true offline access.
 */
export const useFeedStore = create<FeedState>((set, get) => ({
  papers: [],
  fetchedAt: null,
  status: 'idle',
  error: null,

  loadFeed: async (force = false) => {
    if (!force && get().status === 'ready') return;
    set({ status: 'loading', error: null });
    try {
      const res = await fetch('/api/feed');
      if (!res.ok) throw new Error(`Feed request failed: ${res.status}`);
      const data: { papers: Paper[]; fetchedAt: string } = await res.json();
      set({ papers: data.papers, fetchedAt: data.fetchedAt, status: 'ready' });
    } catch (err) {
      set({ status: 'error', error: err instanceof Error ? err.message : 'Unknown error' });
    }
  },

  getPaper: (arxivId: string) => get().papers.find((p) => p.arxivId === arxivId),
}));

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** YYYY-MM-DD in the user's local timezone (not UTC — streaks are a local-midnight concept). */
function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(aKey: string, bKey: string): number {
  const a = new Date(`${aKey}T00:00:00`);
  const b = new Date(`${bKey}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastCompletedAt: string | null; // ISO timestamp of last MVA completion
  lastCompletedDateKey: string | null; // YYYY-MM-DD local, for cheap comparisons
  completedDates: string[]; // YYYY-MM-DD local, one entry per day completed — feeds the heatmap
  readPaperIds: string[]; // arXiv ids already marked read, so re-visits don't re-trigger MVA

  /** True if today's MVA is already done — used to disable the "Mark as Read" button. */
  isCompletedToday: () => boolean;
  /** Re-evaluates the >48h reset rule. Call on app mount / feed load. */
  checkStreakValidity: () => void;
  /** Registers the MVA for today. No-ops if already completed today. */
  markAsRead: (arxivId: string) => void;
}

export const useStreakStore = create<StreakState>()(
  persist(
    (set, get) => ({
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedAt: null,
      lastCompletedDateKey: null,
      completedDates: [],
      readPaperIds: [],

      isCompletedToday: () => {
        const { lastCompletedDateKey } = get();
        return lastCompletedDateKey === localDateKey();
      },

      checkStreakValidity: () => {
        const { lastCompletedAt, currentStreak } = get();
        if (!lastCompletedAt || currentStreak === 0) return;

        const hoursSince =
          (Date.now() - new Date(lastCompletedAt).getTime()) / (1000 * 60 * 60);

        if (hoursSince > 48) {
          set({ currentStreak: 0 });
        }
      },

      markAsRead: (arxivId: string) => {
        const state = get();
        const todayKey = localDateKey();

        if (state.lastCompletedDateKey === todayKey) {
          // Already completed today — just record the paper read, don't double-count streak.
          if (!state.readPaperIds.includes(arxivId)) {
            set({ readPaperIds: [...state.readPaperIds, arxivId] });
          }
          return;
        }

        let nextStreak: number;
        if (state.lastCompletedDateKey === null) {
          nextStreak = 1;
        } else {
          const gap = daysBetween(state.lastCompletedDateKey, todayKey);
          const hoursSince = state.lastCompletedAt
            ? (Date.now() - new Date(state.lastCompletedAt).getTime()) / (1000 * 60 * 60)
            : Infinity;

          // Consecutive local day AND within the 48h grace window -> extend streak.
          nextStreak = gap === 1 && hoursSince <= 48 ? state.currentStreak + 1 : 1;
        }

        set({
          currentStreak: nextStreak,
          longestStreak: Math.max(nextStreak, state.longestStreak),
          lastCompletedAt: new Date().toISOString(),
          lastCompletedDateKey: todayKey,
          completedDates: state.completedDates.includes(todayKey)
            ? state.completedDates
            : [...state.completedDates, todayKey],
          readPaperIds: state.readPaperIds.includes(arxivId)
            ? state.readPaperIds
            : [...state.readPaperIds, arxivId],
        });
      },
    }),
    {
      name: 'sciml-daily-streak', // localStorage key
      version: 1,
    }
  )
);

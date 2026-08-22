'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStreakStore } from '@/lib/store';

export default function Nav() {
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const checkStreakValidity = useStreakStore((s) => s.checkStreakValidity);
  const isCompletedToday = useStreakStore((s) => s.isCompletedToday());

  // Hydration guard: zustand persist reads localStorage after mount, so the
  // first server-rendered pass and the first client pass must agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    checkStreakValidity();
  }, [checkStreakValidity]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 safe-top border-b border-border bg-bg/95 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="font-mono text-sm font-bold tracking-tight text-accent">
          SCIML_DAILY
        </Link>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 font-mono text-sm">
            <span className={mounted && isCompletedToday ? 'text-accent' : 'text-muted'}>
              🔥
            </span>
            <span className="font-bold">{mounted ? currentStreak : 0}</span>
          </div>
          <Link
            href="/stats"
            className="border border-border px-2 py-1 font-mono text-xs text-muted hover:border-accent hover:text-accent"
          >
            STATS
          </Link>
        </div>
      </div>
    </nav>
  );
}

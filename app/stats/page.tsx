'use client';

import { useEffect, useState } from 'react';
import { useStreakStore } from '@/lib/store';
import Heatmap from '@/components/Heatmap';

export default function StatsPage() {
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const longestStreak = useStreakStore((s) => s.longestStreak);
  const completedDates = useStreakStore((s) => s.completedDates);
  const readPaperIds = useStreakStore((s) => s.readPaperIds);
  const checkStreakValidity = useStreakStore((s) => s.checkStreakValidity);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    checkStreakValidity();
  }, [checkStreakValidity]);

  return (
    <div className="space-y-6 px-4">
      <h1 className="text-lg font-bold">Stats</h1>

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="CURRENT STREAK" value={mounted ? currentStreak : 0} suffix="days" />
        <StatTile label="LONGEST STREAK" value={mounted ? longestStreak : 0} suffix="days" />
        <StatTile label="PAPERS READ" value={mounted ? readPaperIds.length : 0} />
        <StatTile label="TOTAL DAYS ACTIVE" value={mounted ? completedDates.length : 0} />
      </div>

      <div className="border border-border bg-surface p-4">
        <h2 className="mb-3 font-mono text-xs text-muted">LAST 16 WEEKS</h2>
        {mounted && <Heatmap completedDates={completedDates} weeks={16} />}
      </div>
    </div>
  );
}

function StatTile({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="border border-border bg-surface p-4">
      <div className="font-mono text-2xl font-bold text-accent">
        {value}
        {suffix && <span className="ml-1 text-xs text-muted">{suffix}</span>}
      </div>
      <div className="mt-1 font-mono text-[10px] text-muted">{label}</div>
    </div>
  );
}

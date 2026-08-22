'use client';

import { useMemo } from 'react';

interface HeatmapProps {
  completedDates: string[]; // YYYY-MM-DD
  weeks?: number; // how many weeks back to render
}

function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** GitHub-style contribution heatmap, built from scratch (no chart lib) to keep the bundle lean. */
export default function Heatmap({ completedDates, weeks = 16 }: HeatmapProps) {
  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

  const days = useMemo(() => {
    const totalDays = weeks * 7;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Align the grid so the last column ends on today, first row is Sunday.
    const endDow = today.getDay(); // 0 = Sunday
    const start = new Date(today);
    start.setDate(start.getDate() - (totalDays - 1 - (6 - endDow)));

    const result: { key: string; completed: boolean }[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = localDateKey(d);
      result.push({ key, completed: completedSet.has(key) });
    }
    return result;
  }, [completedSet, weeks]);

  const columns: { key: string; completed: boolean }[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    columns.push(days.slice(i, i + 7));
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        {columns.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-1">
            {col.map((day) => (
              <div
                key={day.key}
                title={day.key}
                className={`h-3 w-3 border ${
                  day.completed
                    ? 'border-accent bg-accent'
                    : 'border-border bg-surface'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

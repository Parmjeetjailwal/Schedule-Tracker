"use client";

import * as React from "react";
import { Meter } from "@/components/ui/panel";
import {
  formatDuration,
  minutesSinceMidnight,
  minutesToTime,
  todayKey,
  type DayKey,
} from "@/lib/date";

/**
 * Live readout of how far through the configured workday the user is.
 * Renders a neutral state until mounted so server and client markup match.
 */
export function WorkdayProgress({
  date,
  startMinute,
  endMinute,
}: {
  date: DayKey;
  startMinute: number;
  endMinute: number;
}) {
  const [now, setNow] = React.useState<number | null>(null);

  React.useEffect(() => {
    const update = () => setNow(minutesSinceMidnight());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const isToday = date === todayKey();
  const span = Math.max(1, endMinute - startMinute);
  const elapsed = now === null ? 0 : Math.min(span, Math.max(0, now - startMinute));
  const percent = isToday && now !== null ? (elapsed / span) * 100 : 0;

  let statusLabel = `${minutesToTime(startMinute)}–${minutesToTime(endMinute)}`;
  if (!isToday) {
    statusLabel = "Not the current day";
  } else if (now !== null) {
    if (now < startMinute) statusLabel = "Before work hours";
    else if (now > endMinute) statusLabel = "Workday complete";
    else statusLabel = `${formatDuration(span - elapsed)} of work hours left`;
  }

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="mono-label">Workday</span>
        <span className="metric text-[13px] text-ink">
          {isToday && now !== null ? `${Math.round(percent)}%` : "—"}
        </span>
      </div>
      <Meter
        value={percent}
        label="Workday progress"
        barClassName="bg-orange"
        className="mt-2"
      />
      <p className="mt-1.5 truncate text-[11px] text-muted">{statusLabel}</p>
    </div>
  );
}

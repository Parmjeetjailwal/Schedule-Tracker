"use client";

import * as React from "react";
import { Clock, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { TIME_BLOCK_META } from "@/lib/constants";
import {
  minutesSinceMidnight,
  minutesToTime,
  todayKey,
  type DayKey,
} from "@/lib/date";
import type { TimeBlockDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";

const PX_PER_MINUTE = 0.85;

interface LaneBlock extends TimeBlockDTO {
  lane: number;
}

/** Places overlapping blocks side by side so nothing is hidden. */
function assignLanes(blocks: TimeBlockDTO[]): {
  items: LaneBlock[];
  laneCount: number;
} {
  const sorted = [...blocks].sort((a, b) => a.startMinute - b.startMinute);
  const laneEnds: number[] = [];

  const items = sorted.map((block) => {
    let lane = laneEnds.findIndex((end) => end <= block.startMinute);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = block.endMinute;
    return { ...block, lane };
  });

  return { items, laneCount: Math.max(1, laneEnds.length) };
}

function NowMarker({
  date,
  windowStart,
  windowEnd,
}: {
  date: DayKey;
  windowStart: number;
  windowEnd: number;
}) {
  const [minute, setMinute] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (date !== todayKey()) {
      setMinute(null);
      return;
    }
    const update = () => setMinute(minutesSinceMidnight());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [date]);

  if (minute === null || minute < windowStart || minute > windowEnd) return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center gap-1.5"
      style={{ top: (minute - windowStart) * PX_PER_MINUTE }}
      aria-hidden="true"
    >
      <span className="rounded-[4px] bg-orange px-1 text-[13px] font-semibold tabular-nums text-white dark:text-canvas">
        {minutesToTime(minute)}
      </span>
      <span className="h-px flex-1 bg-orange" />
    </div>
  );
}

export function Timeline({
  date,
  blocks,
  workdayStart,
  workdayEnd,
  onEditBlock,
  onAddBlock,
}: {
  date: DayKey;
  blocks: TimeBlockDTO[];
  workdayStart: number;
  workdayEnd: number;
  onEditBlock?: (block: TimeBlockDTO) => void;
  onAddBlock?: () => void;
}) {
  if (blocks.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="No time blocks for this day"
        description="Block out focus time, ops windows, and breaks to shape the day."
        action={
          onAddBlock ? (
            <Button variant="outline" size="sm" onClick={onAddBlock}>
              <Plus />
              Add time block
            </Button>
          ) : undefined
        }
      />
    );
  }

  const earliest = Math.min(workdayStart, ...blocks.map((b) => b.startMinute));
  const latest = Math.max(workdayEnd, ...blocks.map((b) => b.endMinute));
  const windowStart = Math.floor(earliest / 60) * 60;
  const windowEnd = Math.ceil(latest / 60) * 60;
  const height = (windowEnd - windowStart) * PX_PER_MINUTE;

  const hours = Array.from(
    { length: Math.floor((windowEnd - windowStart) / 60) + 1 },
    (_, index) => windowStart + index * 60,
  );

  const { items, laneCount } = assignLanes(blocks);

  return (
    <div className="flex gap-2 overflow-hidden p-3">
      <div className="w-10 shrink-0">
        <div className="relative" style={{ height }}>
          {hours.map((hour) => (
            <span
              key={hour}
              className="absolute right-0 -translate-y-1/2 metric text-[13px] text-muted"
              style={{ top: (hour - windowStart) * PX_PER_MINUTE }}
            >
              {minutesToTime(hour)}
            </span>
          ))}
        </div>
      </div>

      <div className="relative min-w-0 flex-1" style={{ height }}>
        {hours.map((hour) => (
          <div
            key={hour}
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-line"
            style={{ top: (hour - windowStart) * PX_PER_MINUTE }}
          />
        ))}

        <NowMarker
          date={date}
          windowStart={windowStart}
          windowEnd={windowEnd}
        />

        {items.map((block) => {
          const meta = TIME_BLOCK_META[block.kind];
          const top = (block.startMinute - windowStart) * PX_PER_MINUTE;
          const blockHeight = Math.max(
            22,
            (block.endMinute - block.startMinute) * PX_PER_MINUTE - 2,
          );
          const widthPercent = 100 / laneCount;

          const content = (
            <>
              <span
                aria-hidden="true"
                className={cn("absolute inset-y-0 left-0 w-0.5", meta.bar)}
              />
              <span className="block truncate text-[12px] font-medium text-ink">
                {block.label}
              </span>
              <span className="block truncate metric text-[13px] text-muted">
                {minutesToTime(block.startMinute)}–
                {minutesToTime(block.endMinute)}
                {block.taskTitle ? ` · ${block.taskTitle}` : ""}
              </span>
            </>
          );

          const className = cn(
            "absolute overflow-hidden rounded-[8px] border py-1 pl-2.5 pr-1.5 text-left",
            meta.className,
          );

          const style = {
            top,
            height: blockHeight,
            left: `calc(${block.lane * widthPercent}% + ${block.lane ? 2 : 0}px)`,
            width: `calc(${widthPercent}% - 3px)`,
          } as const;

          return onEditBlock ? (
            <button
              key={block.id}
              type="button"
              onClick={() => onEditBlock(block)}
              className={cn(className, "transition-colors hover:border-accent")}
              style={style}
            >
              {content}
            </button>
          ) : (
            <div key={block.id} className={className} style={style}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

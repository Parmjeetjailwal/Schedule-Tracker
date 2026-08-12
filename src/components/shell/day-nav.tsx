"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { addDaysToKey, relativeDayLabel, todayKey, type DayKey } from "@/lib/date";

/** Moves the `?date=` query parameter that day-scoped pages read from. */
export function DayNav({ date }: { date: DayKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [today, setToday] = React.useState<DayKey | null>(null);

  React.useEffect(() => setToday(todayKey()), []);

  const go = React.useCallback(
    (next: DayKey) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("date", next);
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Tooltip label="Previous day">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Previous day"
          onClick={() => go(addDaysToKey(date, -1))}
        >
          <ChevronLeft />
        </Button>
      </Tooltip>

      <Input
        type="date"
        aria-label="Selected date"
        value={date}
        onChange={(event) => {
          if (event.target.value) go(event.target.value);
        }}
        className="h-7 w-[9.5rem] px-2 text-[13px]"
      />

      <Tooltip label="Next day">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next day"
          onClick={() => go(addDaysToKey(date, 1))}
        >
          <ChevronRight />
        </Button>
      </Tooltip>

      <Button
        variant={today && date === today ? "subtle" : "outline"}
        size="sm"
        disabled={!today || date === today}
        onClick={() => today && go(today)}
        className="w-16"
      >
        Today
      </Button>
    </div>
  );
}

export function DayHeading({
  date,
  eyebrow,
}: {
  date: DayKey;
  eyebrow: string;
}) {
  return (
    <div className="min-w-0">
      <p className="mono-label">{eyebrow}</p>
      <h1 className="truncate text-[17px] font-semibold leading-tight text-ink sm:text-lg">
        {relativeDayLabel(date)}
      </h1>
    </div>
  );
}

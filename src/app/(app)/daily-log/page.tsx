import { CircleCheck } from "lucide-react";
import { DayHeading, DayNav } from "@/components/shell/day-nav";
import { EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { DailyLogForm } from "@/features/daily-log/components/daily-log-form";
import { getDailyLog } from "@/features/daily-log/queries";
import { getTasksCompletedOn } from "@/features/tasks/queries";
import { formatDayKey, formatDuration } from "@/lib/date";
import { resolveDateParam } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function DailyLogPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date = resolveDateParam(params.date);

  const [log, completed] = await Promise.all([
    getDailyLog(date),
    getTasksCompletedOn(date),
  ]);

  const totalMinutes = completed.reduce(
    (sum, task) => sum + (task.actualMinutes ?? task.estimateMinutes),
    0,
  );

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayHeading
          date={date}
          eyebrow={`Daily log · ${formatDayKey(date, "d MMM yyyy")}`}
        />
        <DayNav date={date} />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-8">
          <PanelHeader
            title="Log entry"
            meta={log.updatedAt ? "Saved entry" : "New entry"}
          />
          <DailyLogForm date={date} log={log} />
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader
            title="Completed this day"
            meta={`${completed.length} · ${formatDuration(totalMinutes)}`}
          />
          {completed.length === 0 ? (
            <EmptyState
              icon={CircleCheck}
              title="Nothing completed yet"
              description="Tasks you finish on this date are listed here for reference while you write."
            />
          ) : (
            <ul className="p-3">
              {completed.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start gap-2 border-b border-line py-1.5 last:border-b-0"
                >
                  <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-green" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] text-ink">{task.title}</p>
                    <p className="truncate text-[13px] text-muted">
                      {task.category}
                    </p>
                  </div>
                  <span className="shrink-0 metric text-[13px] text-muted">
                    {formatDuration(task.actualMinutes ?? task.estimateMinutes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

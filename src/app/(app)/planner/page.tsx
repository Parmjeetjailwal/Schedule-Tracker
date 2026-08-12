import { DayHeading, DayNav } from "@/components/shell/day-nav";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { StatTile } from "@/components/ui/stat-tile";
import {
  PlannerBoard,
  type DayStat,
} from "@/features/planner/components/planner-board";
import { TimelinePanel } from "@/features/planner/components/timeline-panel";
import { CarryForwardButton } from "@/features/planner/components/carry-forward-button";
import {
  getTasksForDay,
  getTasksForRange,
  getTimeBlocksForDay,
  getUnscheduledTasks,
} from "@/features/tasks/queries";
import { getPreferences } from "@/features/settings/queries";
import { toMetricTask } from "@/features/tasks/mappers";
import { computeDayMetrics } from "@/lib/metrics";
import { OPEN_STATUSES } from "@/lib/constants";
import {
  addDaysToKey,
  formatDayKey,
  formatDuration,
  startOfWeekKey,
  weekKeys,
} from "@/lib/date";
import { resolveDateParam } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date = resolveDateParam(params.date);

  const preferences = await getPreferences();
  const week = weekKeys(startOfWeekKey(date, preferences.weekStartsOn));

  const [weekTasks, dayTasks, backlogTasks, blocks] = await Promise.all([
    getTasksForRange(week),
    getTasksForDay(date),
    getUnscheduledTasks(),
    getTimeBlocksForDay(date),
  ]);

  const metricTasks = weekTasks.map(toMetricTask);
  const stats: DayStat[] = week.map((day) => {
    const metrics = computeDayMetrics(metricTasks, day);
    return {
      date: day,
      total: metrics.total,
      done: metrics.done,
      completionRate: metrics.completionRate,
      plannedMinutes: metrics.plannedMinutes,
    };
  });

  const weekPlanned = stats.reduce((sum, day) => sum + day.plannedMinutes, 0);
  const weekTotal = stats.reduce((sum, day) => sum + day.total, 0);
  const weekDone = stats.reduce((sum, day) => sum + day.done, 0);

  const previousDay = addDaysToKey(date, -1);
  const previousDayTasks = await getTasksForDay(previousDay);
  const openYesterday = previousDayTasks.filter((task) =>
    OPEN_STATUSES.includes(task.status),
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayHeading
          date={date}
          eyebrow={`Planner · week of ${formatDayKey(week[0], "d MMM")}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CarryForwardButton
            from={previousDay}
            to={date}
            count={openYesterday}
          />
          <DayNav date={date} />
        </div>
      </div>

      <Panel>
        <PanelHeader title="Week load" meta={formatDayKey(week[6], "d MMM")} />
        <div className="grid grid-cols-2 gap-4 p-3 sm:grid-cols-4">
          <StatTile label="Tasks this week" value={String(weekTotal)} />
          <StatTile label="Completed" value={String(weekDone)} tone="green" />
          <StatTile label="Planned effort" value={formatDuration(weekPlanned)} />
          <StatTile
            label="Open yesterday"
            value={String(openYesterday)}
            hint={openYesterday ? "Available to carry forward" : "All clear"}
            tone={openYesterday ? "orange" : "default"}
          />
        </div>
      </Panel>

      <PlannerBoard
        date={date}
        stats={stats}
        dayTasks={dayTasks}
        backlogTasks={backlogTasks}
        timelineSlot={
          <TimelinePanel
            date={date}
            blocks={blocks}
            tasks={dayTasks}
            workdayStart={preferences.workdayStartMinute}
            workdayEnd={preferences.workdayEndMinute}
          />
        }
      />
    </div>
  );
}

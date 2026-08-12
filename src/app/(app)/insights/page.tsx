import { TrendingUp } from "lucide-react";
import { EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { StatTile } from "@/components/ui/stat-tile";
import {
  CategoryChart,
  CompletionChart,
  EffortChart,
} from "@/features/insights/components/charts";
import { getTasksForRange } from "@/features/tasks/queries";
import { getPreferences } from "@/features/settings/queries";
import { toMetricTask } from "@/features/tasks/mappers";
import {
  computeCategoryBreakdown,
  computeRangeMetrics,
  computeWeeklySummary,
} from "@/lib/metrics";
import { formatDayKey, formatDuration, trailingKeys } from "@/lib/date";
import { resolveDateParam } from "@/lib/params";
import { DayNav } from "@/components/shell/day-nav";

export const dynamic = "force-dynamic";

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date = resolveDateParam(params.date);

  await getPreferences();
  const days = trailingKeys(date, 7);
  const tasks = await getTasksForRange(days);
  const metricTasks = tasks.map(toMetricTask);

  const perDay = computeRangeMetrics(metricTasks, days);
  const summary = computeWeeklySummary(metricTasks, days);
  const categories = computeCategoryBreakdown(metricTasks);

  const hasData = summary.totalTasks > 0;

  const effortData = perDay.map((day) => ({
    label: formatDayKey(day.date, "EEE"),
    planned: day.plannedMinutes,
    actual: day.actualMinutes,
  }));

  const completionData = perDay.map((day) => ({
    label: formatDayKey(day.date, "EEE"),
    rate: day.completionRate,
    done: day.done,
    total: day.total,
  }));

  const categoryData = categories.map((item) => ({
    category: item.category,
    total: item.total,
    done: item.done,
  }));

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="mono-label">
            Insights · {formatDayKey(days[0], "d MMM")} –{" "}
            {formatDayKey(days[6], "d MMM")}
          </p>
          <h1 className="truncate text-[17px] font-semibold leading-tight text-ink sm:text-lg">
            Last 7 days
          </h1>
        </div>
        <DayNav date={date} />
      </div>

      {!hasData ? (
        <Panel>
          <PanelHeader title="Weekly summary" />
          <EmptyState
            icon={TrendingUp}
            title="No tasks in this window"
            description="Plan work across a few days and the charts will fill in from your real data."
          />
        </Panel>
      ) : (
        <>
          <Panel>
            <PanelHeader
              title="Weekly summary"
              meta={`${summary.totalTasks} tasks`}
            />
            <div className="grid grid-cols-2 gap-4 p-3 sm:grid-cols-3 xl:grid-cols-6">
              <StatTile
                label="Completion"
                value={`${summary.completionRate}%`}
                hint={`${summary.doneTasks} of ${summary.totalTasks}`}
                tone="green"
              />
              <StatTile
                label="Planned effort"
                value={formatDuration(summary.plannedMinutes)}
              />
              <StatTile
                label="Recorded effort"
                value={formatDuration(summary.actualMinutes)}
                tone="orange"
              />
              <StatTile
                label="Blocked"
                value={String(summary.blockedTasks)}
                tone={summary.blockedTasks ? "red" : "default"}
              />
              <StatTile
                label="Busiest day"
                value={
                  summary.busiestDay
                    ? formatDayKey(summary.busiestDay, "EEE")
                    : "—"
                }
                hint={
                  summary.busiestDay
                    ? formatDayKey(summary.busiestDay, "d MMM")
                    : undefined
                }
              />
              <StatTile
                label="Carried over"
                value={String(summary.carriedTasks)}
                hint={
                  summary.strongestDay
                    ? `Best: ${formatDayKey(summary.strongestDay, "EEE")}`
                    : undefined
                }
                tone={summary.carriedTasks ? "orange" : "default"}
              />
            </div>
          </Panel>

          <div className="grid gap-3 xl:grid-cols-2">
            <Panel>
              <PanelHeader
                title="Planned vs recorded effort"
                meta="Minutes per day"
              />
              <EffortChart data={effortData} />
            </Panel>

            <Panel>
              <PanelHeader
                title="Completion rate"
                meta="Percent per day"
              />
              <CompletionChart data={completionData} />
            </Panel>
          </div>

          <Panel>
            <PanelHeader
              title="Tasks by category"
              meta={`${categories.length} categories`}
            />
            <CategoryChart data={categoryData} />
          </Panel>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import {
  Ban,
  CircleCheck,
  Inbox,
  ListChecks,
  NotebookPen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Meter, Panel, PanelHeader } from "@/components/ui/panel";
import { StatTile } from "@/components/ui/stat-tile";
import { DayHeading, DayNav } from "@/components/shell/day-nav";
import { TaskRow } from "@/features/tasks/components/task-row";
import { Timeline } from "@/features/planner/components/timeline";
import { SplitView } from "@/components/ui/split-view";
import { MoveOverdueButton } from "@/features/planner/components/move-overdue-button";
import { WorkdayProgress } from "@/features/today/components/workday-progress";
import {
  getOverdueTasks,
  getTasksForDay,
  getTimeBlocksForDay,
} from "@/features/tasks/queries";
import { getDailyLog } from "@/features/daily-log/queries";
import { getPreferences } from "@/features/settings/queries";
import { toMetricTask } from "@/features/tasks/mappers";
import { computeDayMetrics, comparePriorityQueue } from "@/lib/metrics";
import { formatDayKey, formatDuration } from "@/lib/date";
import { resolveDateParam } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date = resolveDateParam(params.date);

  const [preferences, tasks, blocks, log, overdue] = await Promise.all([
    getPreferences(),
    getTasksForDay(date),
    getTimeBlocksForDay(date),
    getDailyLog(date),
    getOverdueTasks(date),
  ]);

  const metrics = computeDayMetrics(tasks.map(toMetricTask), date);
  const openTasks = tasks
    .filter((task) => task.status !== "DONE")
    .sort((a, b) => comparePriorityQueue(toMetricTask(a), toMetricTask(b)));
  const blockedTasks = tasks.filter((task) => task.status === "BLOCKED");
  const doneTasks = tasks.filter((task) => task.status === "DONE");

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayHeading date={date} eyebrow={`Command center · ${formatDayKey(date, "d MMM yyyy")}`} />
        <DayNav date={date} />
      </div>

      <Panel>
        <PanelHeader
          title="Day signal"
          meta={`${metrics.total} scheduled`}
          actions={
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/planner?date=${date}`}>Open planner</Link>
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 p-3 sm:grid-cols-3 xl:grid-cols-5">
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="mono-label">Completion</span>
              <span className="metric text-[13px] text-ink">
                {metrics.completionRate}%
              </span>
            </div>
            <Meter
              value={metrics.completionRate}
              label="Task completion"
              barClassName="bg-green"
              className="mt-2"
            />
            <p className="mt-1.5 truncate text-[11px] text-muted">
              {metrics.done} of {metrics.total} complete
            </p>
          </div>

          <WorkdayProgress
            date={date}
            startMinute={preferences.workdayStartMinute}
            endMinute={preferences.workdayEndMinute}
          />

          <StatTile
            label="Planned"
            value={formatDuration(metrics.plannedMinutes)}
            hint="Estimated effort"
          />
          <StatTile
            label="Completed"
            value={formatDuration(metrics.actualMinutes)}
            hint="Recorded effort"
            tone="green"
          />
          <StatTile
            label="Blocked"
            value={String(metrics.blocked)}
            hint={metrics.blocked ? "Needs unblocking" : "Nothing blocked"}
            tone={metrics.blocked ? "red" : "default"}
          />
        </div>
      </Panel>

      {overdue.length > 0 ? (
        <Panel className="border-orange/40">
          <PanelHeader
            title="Unfinished from earlier days"
            meta={`${overdue.length} open`}
            actions={
              <MoveOverdueButton to={date} count={overdue.length} />
            }
          />
          <div>
            {overdue.slice(0, 5).map((task) => (
              <TaskRow key={task.id} task={task} showPlannedDate />
            ))}
          </div>
        </Panel>
      ) : null}

      <SplitView
        storageKey="today"
        defaultRatio={0.58}
        label="Resize priority queue and timeline"
        left={
          <Panel>
            <PanelHeader
              title="Priority queue"
              meta={`${openTasks.length} open`}
            />
            {openTasks.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing open for this day"
                description="Use Quick add, or pull work in from the planner."
                action={
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/planner?date=${date}`}>Plan this day</Link>
                  </Button>
                }
              />
            ) : (
              <div>
                {openTasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </div>
            )}
          </Panel>
        }
        right={
          <Panel>
            <PanelHeader
              title="Timeline"
              meta={`${blocks.length} blocks`}
              actions={
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/planner?date=${date}`}>Edit blocks</Link>
                </Button>
              }
            />
            <Timeline
              date={date}
              blocks={blocks}
              workdayStart={preferences.workdayStartMinute}
              workdayEnd={preferences.workdayEndMinute}
            />
          </Panel>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-5">
          <PanelHeader
            title="Blocked work"
            meta={blockedTasks.length ? `${blockedTasks.length} waiting` : undefined}
          />
          {blockedTasks.length === 0 ? (
            <EmptyState
              icon={Ban}
              title="Nothing is blocked"
              description="Blocked tasks and their reasons appear here."
            />
          ) : (
            <div>
              {blockedTasks.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </div>
          )}
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader
            title="Daily log"
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/daily-log?date=${date}`}>Open log</Link>
              </Button>
            }
          />
          {log.topFocus || log.accomplishments || log.blockers ? (
            <div className="space-y-3 p-3">
              {log.topFocus ? (
                <div>
                  <p className="mono-label">Top focus</p>
                  <p className="mt-1 text-[13px] leading-snug text-ink">
                    {log.topFocus}
                  </p>
                </div>
              ) : null}
              {log.accomplishments ? (
                <div>
                  <p className="mono-label">Accomplishments</p>
                  <p className="mt-1 line-clamp-4 whitespace-pre-line text-[12px] leading-relaxed text-muted">
                    {log.accomplishments}
                  </p>
                </div>
              ) : null}
              {log.blockers ? (
                <div>
                  <p className="mono-label">Blockers</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-[12px] leading-relaxed text-muted">
                    {log.blockers}
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              icon={NotebookPen}
              title="No log entry yet"
              description="Record what moved, what blocked you, and the handoff."
              action={
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/daily-log?date=${date}`}>Write the log</Link>
                </Button>
              }
            />
          )}
        </Panel>

        <Panel className="xl:col-span-3">
          <PanelHeader
            title="Completed"
            meta={`${doneTasks.length} done`}
          />
          {doneTasks.length === 0 ? (
            <EmptyState
              icon={CircleCheck}
              title="Nothing completed yet"
              description="Finished tasks land here as you tick them off."
            />
          ) : (
            <ul className="max-h-72 overflow-y-auto p-3">
              {doneTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start gap-2 border-b border-line py-1.5 last:border-b-0"
                >
                  <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-green" />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-muted line-through">
                    {task.title}
                  </span>
                  <span className="shrink-0 metric text-[13px] text-muted">
                    {formatDuration(task.actualMinutes ?? task.estimateMinutes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="flex items-center gap-1.5 px-1 pb-1 text-[11px] text-muted">
        <ListChecks className="size-3.5" />
        Press <kbd className="rounded-[6px] border border-line bg-panel px-1 font-mono">N</kbd>{" "}
        anywhere to capture a task.
      </p>
    </div>
  );
}

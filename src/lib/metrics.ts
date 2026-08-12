import type { DayKey } from "./date";
import { toDayKey } from "./date";
import type { TaskPriority, TaskStatus } from "./constants";
import { PRIORITY_META } from "./constants";

/**
 * Analytics operate on this minimal shape rather than Prisma models so the
 * calculations stay pure and directly unit-testable.
 */
export interface MetricTask {
  id: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  plannedDate: DayKey | null;
  estimateMinutes: number;
  actualMinutes: number | null;
  completedAt: Date | null;
  carriedCount: number;
}

export interface DayMetrics {
  date: DayKey;
  total: number;
  done: number;
  open: number;
  blocked: number;
  plannedMinutes: number;
  actualMinutes: number;
  completionRate: number;
}

function safeRate(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export function tasksForDay(
  tasks: MetricTask[],
  date: DayKey,
): MetricTask[] {
  return tasks.filter((task) => task.plannedDate === date);
}

export function computeDayMetrics(
  tasks: MetricTask[],
  date: DayKey,
): DayMetrics {
  const scoped = tasksForDay(tasks, date);
  const done = scoped.filter((task) => task.status === "DONE");
  const blocked = scoped.filter((task) => task.status === "BLOCKED");

  return {
    date,
    total: scoped.length,
    done: done.length,
    open: scoped.length - done.length,
    blocked: blocked.length,
    plannedMinutes: scoped.reduce((sum, task) => sum + task.estimateMinutes, 0),
    actualMinutes: done.reduce(
      (sum, task) => sum + (task.actualMinutes ?? task.estimateMinutes),
      0,
    ),
    completionRate: safeRate(done.length, scoped.length),
  };
}

export function computeRangeMetrics(
  tasks: MetricTask[],
  dates: DayKey[],
): DayMetrics[] {
  return dates.map((date) => computeDayMetrics(tasks, date));
}

export interface CategoryMetric {
  category: string;
  total: number;
  done: number;
  minutes: number;
}

export function computeCategoryBreakdown(
  tasks: MetricTask[],
): CategoryMetric[] {
  const buckets = new Map<string, CategoryMetric>();

  for (const task of tasks) {
    const bucket = buckets.get(task.category) ?? {
      category: task.category,
      total: 0,
      done: 0,
      minutes: 0,
    };
    bucket.total += 1;
    if (task.status === "DONE") bucket.done += 1;
    bucket.minutes += task.actualMinutes ?? task.estimateMinutes;
    buckets.set(task.category, bucket);
  }

  return [...buckets.values()].sort((a, b) => b.total - a.total);
}

export interface WeeklySummary {
  totalTasks: number;
  doneTasks: number;
  completionRate: number;
  plannedMinutes: number;
  actualMinutes: number;
  blockedTasks: number;
  carriedTasks: number;
  busiestDay: DayKey | null;
  strongestDay: DayKey | null;
}

export function computeWeeklySummary(
  tasks: MetricTask[],
  dates: DayKey[],
): WeeklySummary {
  const perDay = computeRangeMetrics(tasks, dates);
  const scoped = tasks.filter(
    (task) => task.plannedDate && dates.includes(task.plannedDate),
  );

  const busiest = perDay.reduce<DayMetrics | null>((best, day) => {
    if (day.total === 0) return best;
    if (!best || day.total > best.total) return day;
    return best;
  }, null);

  const strongest = perDay.reduce<DayMetrics | null>((best, day) => {
    if (day.total === 0) return best;
    if (!best) return day;
    if (day.completionRate > best.completionRate) return day;
    if (day.completionRate === best.completionRate && day.done > best.done) {
      return day;
    }
    return best;
  }, null);

  const doneTasks = scoped.filter((task) => task.status === "DONE").length;

  return {
    totalTasks: scoped.length,
    doneTasks,
    completionRate: safeRate(doneTasks, scoped.length),
    plannedMinutes: perDay.reduce((sum, day) => sum + day.plannedMinutes, 0),
    actualMinutes: perDay.reduce((sum, day) => sum + day.actualMinutes, 0),
    blockedTasks: scoped.filter((task) => task.status === "BLOCKED").length,
    carriedTasks: scoped.filter((task) => task.carriedCount > 0).length,
    busiestDay: busiest?.date ?? null,
    strongestDay: strongest?.date ?? null,
  };
}

/** Priority first, then earliest due date, then manual sort order. */
export function comparePriorityQueue(
  a: MetricTask & { dueDate?: DayKey | null; sortOrder?: number },
  b: MetricTask & { dueDate?: DayKey | null; sortOrder?: number },
): number {
  const rank = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
  if (rank !== 0) return rank;

  if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  if (a.dueDate && !b.dueDate) return -1;
  if (!a.dueDate && b.dueDate) return 1;

  return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
}

/** Tasks completed on a given calendar day, for the daily log. */
export function completedOnDay(
  tasks: MetricTask[],
  date: DayKey,
): MetricTask[] {
  return tasks.filter(
    (task) => task.completedAt && toDayKey(task.completedAt) === date,
  );
}

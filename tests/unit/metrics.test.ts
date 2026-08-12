import { describe, expect, it } from "vitest";
import {
  comparePriorityQueue,
  completedOnDay,
  computeCategoryBreakdown,
  computeDayMetrics,
  computeRangeMetrics,
  computeWeeklySummary,
  type MetricTask,
} from "@/lib/metrics";

function task(overrides: Partial<MetricTask> = {}): MetricTask {
  return {
    id: Math.random().toString(36).slice(2),
    status: "PLANNED",
    priority: "P2",
    category: "Incident",
    plannedDate: "2026-08-12",
    estimateMinutes: 30,
    actualMinutes: null,
    completedAt: null,
    carriedCount: 0,
    ...overrides,
  };
}

describe("computeDayMetrics", () => {
  it("returns zeroes for a day with no tasks", () => {
    expect(computeDayMetrics([], "2026-08-12")).toEqual({
      date: "2026-08-12",
      total: 0,
      done: 0,
      open: 0,
      blocked: 0,
      plannedMinutes: 0,
      actualMinutes: 0,
      completionRate: 0,
    });
  });

  it("counts only tasks planned for that day", () => {
    const metrics = computeDayMetrics(
      [
        task({ plannedDate: "2026-08-12" }),
        task({ plannedDate: "2026-08-13" }),
        task({ plannedDate: null }),
      ],
      "2026-08-12",
    );
    expect(metrics.total).toBe(1);
  });

  it("computes completion rate and effort totals", () => {
    const metrics = computeDayMetrics(
      [
        task({ status: "DONE", estimateMinutes: 60, actualMinutes: 45 }),
        task({ status: "DONE", estimateMinutes: 30 }),
        task({ status: "BLOCKED", estimateMinutes: 30 }),
        task({ status: "IN_PROGRESS", estimateMinutes: 30 }),
      ],
      "2026-08-12",
    );

    expect(metrics.total).toBe(4);
    expect(metrics.done).toBe(2);
    expect(metrics.open).toBe(2);
    expect(metrics.blocked).toBe(1);
    expect(metrics.plannedMinutes).toBe(150);
    // Falls back to the estimate when no actual time was recorded.
    expect(metrics.actualMinutes).toBe(75);
    expect(metrics.completionRate).toBe(50);
  });

  it("never divides by zero", () => {
    expect(computeDayMetrics([task({ plannedDate: "2026-01-01" })], "2026-08-12").completionRate).toBe(0);
  });
});

describe("computeRangeMetrics", () => {
  it("returns one entry per requested day in order", () => {
    const result = computeRangeMetrics(
      [task({ plannedDate: "2026-08-11", status: "DONE" })],
      ["2026-08-10", "2026-08-11", "2026-08-12"],
    );
    expect(result.map((day) => day.date)).toEqual([
      "2026-08-10",
      "2026-08-11",
      "2026-08-12",
    ]);
    expect(result[1].done).toBe(1);
  });
});

describe("computeCategoryBreakdown", () => {
  it("groups by category and sorts by volume", () => {
    const result = computeCategoryBreakdown([
      task({ category: "Incident", status: "DONE" }),
      task({ category: "Incident" }),
      task({ category: "Change" }),
    ]);

    expect(result[0]).toMatchObject({ category: "Incident", total: 2, done: 1 });
    expect(result[1]).toMatchObject({ category: "Change", total: 1, done: 0 });
  });
});

describe("computeWeeklySummary", () => {
  const days = ["2026-08-10", "2026-08-11", "2026-08-12"];

  it("summarises an empty week safely", () => {
    const summary = computeWeeklySummary([], days);
    expect(summary.totalTasks).toBe(0);
    expect(summary.completionRate).toBe(0);
    expect(summary.busiestDay).toBeNull();
    expect(summary.strongestDay).toBeNull();
  });

  it("identifies the busiest and strongest days", () => {
    const summary = computeWeeklySummary(
      [
        task({ plannedDate: "2026-08-10", status: "DONE" }),
        task({ plannedDate: "2026-08-10", status: "PLANNED" }),
        task({ plannedDate: "2026-08-10", status: "PLANNED" }),
        task({ plannedDate: "2026-08-11", status: "DONE" }),
        task({ plannedDate: "2026-08-12", status: "BLOCKED", carriedCount: 2 }),
      ],
      days,
    );

    expect(summary.totalTasks).toBe(5);
    expect(summary.doneTasks).toBe(2);
    expect(summary.completionRate).toBe(40);
    expect(summary.blockedTasks).toBe(1);
    expect(summary.carriedTasks).toBe(1);
    expect(summary.busiestDay).toBe("2026-08-10");
    expect(summary.strongestDay).toBe("2026-08-11");
  });

  it("ignores tasks outside the window", () => {
    const summary = computeWeeklySummary(
      [task({ plannedDate: "2026-07-01", status: "DONE" })],
      days,
    );
    expect(summary.totalTasks).toBe(0);
  });
});

describe("comparePriorityQueue", () => {
  it("sorts by priority first", () => {
    const items = [
      { ...task({ priority: "P3" }), sortOrder: 0 },
      { ...task({ priority: "P0" }), sortOrder: 1 },
      { ...task({ priority: "P2" }), sortOrder: 2 },
    ];
    expect(items.sort(comparePriorityQueue).map((t) => t.priority)).toEqual([
      "P0",
      "P2",
      "P3",
    ]);
  });

  it("breaks ties with the earliest due date", () => {
    const items = [
      { ...task({ priority: "P1" }), dueDate: "2026-08-20", sortOrder: 0 },
      { ...task({ priority: "P1" }), dueDate: "2026-08-12", sortOrder: 1 },
      { ...task({ priority: "P1" }), dueDate: null, sortOrder: 2 },
    ];
    expect(items.sort(comparePriorityQueue).map((t) => t.dueDate)).toEqual([
      "2026-08-12",
      "2026-08-20",
      null,
    ]);
  });
});

describe("completedOnDay", () => {
  it("matches on the local calendar day of completion", () => {
    const result = completedOnDay(
      [
        task({ completedAt: new Date(2026, 7, 12, 23, 45) }),
        task({ completedAt: new Date(2026, 7, 13, 0, 15) }),
        task({ completedAt: null }),
      ],
      "2026-08-12",
    );
    expect(result).toHaveLength(1);
  });
});

import { describe, expect, it } from "vitest";
import {
  dailyLogSchema,
  preferencesSchema,
  taskFilterSchema,
  taskInputSchema,
  timeBlockSchema,
} from "@/lib/validation";
import { parseTags, toServerPayload } from "@/features/tasks/form-schema";

describe("taskInputSchema", () => {
  it("applies defaults for a minimal task", () => {
    const result = taskInputSchema.parse({
      title: "  Patch the node pool  ",
      category: "Maintenance",
    });

    expect(result.title).toBe("Patch the node pool");
    expect(result.status).toBe("BACKLOG");
    expect(result.priority).toBe("P2");
    expect(result.estimateMinutes).toBe(30);
    expect(result.tags).toEqual([]);
  });

  it("rejects an empty title", () => {
    const result = taskInputSchema.safeParse({ title: "   ", category: "Personal" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid planned date", () => {
    const result = taskInputSchema.safeParse({
      title: "Task",
      category: "Personal",
      plannedDate: "2026-02-30",
    });
    expect(result.success).toBe(false);
  });

  it("treats an empty date string as no date", () => {
    const result = taskInputSchema.parse({
      title: "Task",
      category: "Personal",
      plannedDate: "",
    });
    expect(result.plannedDate).toBeNull();
  });

  it("rejects estimates beyond a single day", () => {
    expect(
      taskInputSchema.safeParse({
        title: "Task",
        category: "Personal",
        estimateMinutes: 2000,
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported recurrence rule", () => {
    expect(
      taskInputSchema.safeParse({
        title: "Task",
        category: "Personal",
        recurrenceRule: "EVERY BLUE MOON",
      }).success,
    ).toBe(false);
  });
});

describe("timeBlockSchema", () => {
  it("requires the end to come after the start", () => {
    const result = timeBlockSchema.safeParse({
      date: "2026-08-12",
      label: "Focus",
      startMinute: 600,
      endMinute: 540,
    });
    expect(result.success).toBe(false);
  });

  it("accepts a valid block", () => {
    const result = timeBlockSchema.parse({
      date: "2026-08-12",
      label: "Focus",
      startMinute: 540,
      endMinute: 600,
    });
    expect(result.kind).toBe("FOCUS");
    expect(result.taskId).toBeNull();
  });
});

describe("preferencesSchema", () => {
  it("requires the workday to end after it starts", () => {
    expect(
      preferencesSchema.safeParse({
        workdayStartMinute: 600,
        workdayEndMinute: 540,
        weekStartsOn: 1,
        defaultView: "today",
        theme: "light",
      }).success,
    ).toBe(false);
  });
});

describe("dailyLogSchema", () => {
  it("normalises blank fields to null", () => {
    const result = dailyLogSchema.parse({ date: "2026-08-12", notes: "" });
    expect(result.notes).toBeNull();
  });
});

describe("taskFilterSchema", () => {
  it("falls back to sensible defaults", () => {
    const result = taskFilterSchema.parse({});
    expect(result.sort).toBe("priority");
    expect(result.view).toBe("board");
    expect(result.archived).toBe(false);
  });

  it("parses the archived flag as a boolean", () => {
    expect(taskFilterSchema.parse({ archived: "true" }).archived).toBe(true);
  });
});

describe("form payload mapping", () => {
  it("splits, trims, and de-duplicates tags", () => {
    expect(parseTags("on-call, security , on-call,, ")).toEqual([
      "on-call",
      "security",
    ]);
  });

  it("converts blank optional fields to undefined or null", () => {
    const payload = toServerPayload({
      title: "Task",
      description: "  ",
      status: "PLANNED",
      priority: "P1",
      category: "Change",
      plannedDate: "",
      dueDate: "",
      estimateMinutes: 45,
      actualMinutes: "",
      blockedReason: "",
      recurrenceRule: "",
      tagsText: "",
      subtasks: [],
    });

    expect(payload.description).toBeUndefined();
    expect(payload.plannedDate).toBeUndefined();
    expect(payload.actualMinutes).toBeNull();
    expect(taskInputSchema.safeParse(payload).success).toBe(true);
  });
});

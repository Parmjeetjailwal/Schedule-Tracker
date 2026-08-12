// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const { prisma } = await import("@/lib/db");
const {
  archiveTask,
  carryForwardTasks,
  carryOverdueForward,
  createTask,
  deleteTask,
  duplicateTask,
  restoreTask,
  scheduleTask,
  setTaskStatus,
  updateTask,
} = await import("@/features/tasks/actions");

async function resetDb() {
  await prisma.taskTag.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.timeBlock.deleteMany();
  await prisma.task.deleteMany();
  await prisma.tag.deleteMany();
}

function baseInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Patch AKS node pool",
    category: "Maintenance",
    priority: "P1",
    status: "PLANNED",
    plannedDate: "2026-08-12",
    estimateMinutes: 90,
    ...overrides,
  };
}

beforeEach(resetDb);

describe("createTask", () => {
  it("persists a task with tags and subtasks", async () => {
    const result = await createTask(
      baseInput({
        tags: ["aks", "patching", "aks"],
        subtasks: [
          { title: "Drain nodes", done: false },
          { title: "Verify workloads", done: true },
        ],
      }),
    );

    expect(result.ok).toBe(true);

    const task = await prisma.task.findFirstOrThrow({
      include: { tags: { include: { tag: true } }, subtasks: true },
    });

    expect(task.title).toBe("Patch AKS node pool");
    expect(task.estimateMinutes).toBe(90);
    // Duplicate tag names are collapsed.
    expect(task.tags).toHaveLength(2);
    expect(task.subtasks).toHaveLength(2);
    expect(task.completedAt).toBeNull();
  });

  it("stamps completedAt when created as done", async () => {
    await createTask(baseInput({ status: "DONE" }));
    const task = await prisma.task.findFirstOrThrow();
    expect(task.completedAt).not.toBeNull();
  });

  it("rejects an empty title without writing a row", async () => {
    const result = await createTask(baseInput({ title: "   " }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/title/i);
    expect(await prisma.task.count()).toBe(0);
  });

  it("rejects an invalid calendar date", async () => {
    const result = await createTask(baseInput({ plannedDate: "2026-02-30" }));
    expect(result.ok).toBe(false);
    expect(await prisma.task.count()).toBe(0);
  });
});

describe("updateTask", () => {
  it("updates fields and replaces tags", async () => {
    await createTask(baseInput({ tags: ["aks"] }));
    const created = await prisma.task.findFirstOrThrow();

    const result = await updateTask(
      created.id,
      baseInput({ title: "Patch node pool wave 2", tags: ["patching"] }),
    );
    expect(result.ok).toBe(true);

    const updated = await prisma.task.findFirstOrThrow({
      where: { id: created.id },
      include: { tags: { include: { tag: true } } },
    });
    expect(updated.title).toBe("Patch node pool wave 2");
    expect(updated.tags.map((link) => link.tag.name)).toEqual(["patching"]);
  });

  it("reports a missing task instead of throwing", async () => {
    const result = await updateTask("does-not-exist", baseInput());
    expect(result.ok).toBe(false);
  });

  it("clears the blocked reason when leaving the blocked state", async () => {
    await createTask(
      baseInput({ status: "BLOCKED", blockedReason: "Waiting on network" }),
    );
    const created = await prisma.task.findFirstOrThrow();
    expect(created.blockedReason).toBe("Waiting on network");

    await updateTask(created.id, baseInput({ status: "IN_PROGRESS" }));
    const updated = await prisma.task.findFirstOrThrow({ where: { id: created.id } });
    expect(updated.blockedReason).toBeNull();
  });
});

describe("setTaskStatus", () => {
  it("records completion time and falls back to the estimate for effort", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    await setTaskStatus({ id: created.id, status: "DONE" });

    const done = await prisma.task.findFirstOrThrow({ where: { id: created.id } });
    expect(done.status).toBe("DONE");
    expect(done.completedAt).not.toBeNull();
    expect(done.actualMinutes).toBe(90);
  });

  it("clears completion data when reopened", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    await setTaskStatus({ id: created.id, status: "DONE" });
    await setTaskStatus({ id: created.id, status: "PLANNED" });

    const reopened = await prisma.task.findFirstOrThrow({ where: { id: created.id } });
    expect(reopened.status).toBe("PLANNED");
    expect(reopened.completedAt).toBeNull();
  });

  it("rejects an unknown status", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    const result = await setTaskStatus({ id: created.id, status: "SOMEDAY" });
    expect(result.ok).toBe(false);
  });
});

describe("recurring tasks", () => {
  it("schedules the next occurrence when completed", async () => {
    await createTask(
      baseInput({
        title: "Triage overnight alerts",
        recurrenceRule: "FREQ=DAILY",
        plannedDate: "2026-08-12",
      }),
    );
    const created = await prisma.task.findFirstOrThrow();

    await setTaskStatus({ id: created.id, status: "DONE" });

    const next = await prisma.task.findFirstOrThrow({
      where: { plannedDate: "2026-08-13" },
    });
    expect(next.title).toBe("Triage overnight alerts");
    expect(next.status).toBe("PLANNED");
    expect(next.completedAt).toBeNull();
    expect(next.recurrenceRule).toBe("FREQ=DAILY");
  });

  it("does not duplicate the follow-up when completed twice", async () => {
    await createTask(
      baseInput({ recurrenceRule: "FREQ=DAILY", plannedDate: "2026-08-12" }),
    );
    const created = await prisma.task.findFirstOrThrow();

    await setTaskStatus({ id: created.id, status: "DONE" });
    await setTaskStatus({ id: created.id, status: "PLANNED" });
    await setTaskStatus({ id: created.id, status: "DONE" });

    expect(await prisma.task.count({ where: { plannedDate: "2026-08-13" } })).toBe(1);
  });

  it("leaves non-recurring tasks alone", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    await setTaskStatus({ id: created.id, status: "DONE" });
    expect(await prisma.task.count()).toBe(1);
  });
});

describe("duplicate, archive, and delete", () => {
  it("duplicates a task into the backlog", async () => {
    await createTask(baseInput({ subtasks: [{ title: "Drain nodes", done: true }] }));
    const created = await prisma.task.findFirstOrThrow();

    await duplicateTask(created.id);

    const copy = await prisma.task.findFirstOrThrow({
      where: { title: { contains: "(copy)" } },
      include: { subtasks: true },
    });
    expect(copy.status).toBe("BACKLOG");
    // Steps are copied but reset so the duplicate starts fresh.
    expect(copy.subtasks[0].done).toBe(false);
  });

  it("archives and restores without deleting", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    await archiveTask(created.id);
    expect((await prisma.task.findFirstOrThrow()).archivedAt).not.toBeNull();

    await restoreTask(created.id);
    expect((await prisma.task.findFirstOrThrow()).archivedAt).toBeNull();
  });

  it("removes subtasks along with the task", async () => {
    await createTask(baseInput({ subtasks: [{ title: "Drain nodes", done: false }] }));
    const created = await prisma.task.findFirstOrThrow();

    await deleteTask(created.id);

    expect(await prisma.task.count()).toBe(0);
    expect(await prisma.subtask.count()).toBe(0);
  });
});

describe("scheduleTask", () => {
  it("promotes a backlog task when it is given a date", async () => {
    await createTask(baseInput({ status: "BACKLOG", plannedDate: "" }));
    const created = await prisma.task.findFirstOrThrow();

    await scheduleTask({ id: created.id, plannedDate: "2026-08-14" });

    const scheduled = await prisma.task.findFirstOrThrow();
    expect(scheduled.plannedDate).toBe("2026-08-14");
    expect(scheduled.status).toBe("PLANNED");
  });

  it("moves a task back to the backlog", async () => {
    await createTask(baseInput());
    const created = await prisma.task.findFirstOrThrow();

    await scheduleTask({ id: created.id, plannedDate: "" });
    expect((await prisma.task.findFirstOrThrow()).plannedDate).toBeNull();
  });

  it("keeps an in-progress status when rescheduled", async () => {
    await createTask(baseInput({ status: "IN_PROGRESS" }));
    const created = await prisma.task.findFirstOrThrow();

    await scheduleTask({ id: created.id, plannedDate: "2026-08-15" });
    expect((await prisma.task.findFirstOrThrow()).status).toBe("IN_PROGRESS");
  });
});

describe("carryForwardTasks", () => {
  it("moves only unfinished work and records the carry", async () => {
    await createTask(baseInput({ title: "Open item", plannedDate: "2026-08-12" }));
    await createTask(
      baseInput({ title: "Blocked item", status: "BLOCKED", plannedDate: "2026-08-12" }),
    );
    await createTask(
      baseInput({ title: "Finished item", status: "DONE", plannedDate: "2026-08-12" }),
    );

    const result = await carryForwardTasks({ from: "2026-08-12", to: "2026-08-13" });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe(2);

    const moved = await prisma.task.findMany({ where: { plannedDate: "2026-08-13" } });
    expect(moved).toHaveLength(2);
    expect(moved.every((task) => task.carriedCount === 1)).toBe(true);

    const stayed = await prisma.task.findFirstOrThrow({
      where: { plannedDate: "2026-08-12" },
    });
    expect(stayed.title).toBe("Finished item");
  });

  it("increments the carry count on repeated moves", async () => {
    await createTask(baseInput({ plannedDate: "2026-08-12" }));

    await carryForwardTasks({ from: "2026-08-12", to: "2026-08-13" });
    await carryForwardTasks({ from: "2026-08-13", to: "2026-08-14" });

    expect((await prisma.task.findFirstOrThrow()).carriedCount).toBe(2);
  });

  it("ignores archived tasks", async () => {
    await createTask(baseInput({ plannedDate: "2026-08-12" }));
    const created = await prisma.task.findFirstOrThrow();
    await archiveTask(created.id);

    const result = await carryForwardTasks({ from: "2026-08-12", to: "2026-08-13" });
    if (result.ok) expect(result.data).toBe(0);
  });

  it("reports zero when there is nothing to move", async () => {
    const result = await carryForwardTasks({ from: "2026-08-12", to: "2026-08-13" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe(0);
  });
});

describe("carryOverdueForward", () => {
  it("gathers unfinished work from every earlier day", async () => {
    await createTask(baseInput({ title: "Two days ago", plannedDate: "2026-08-10" }));
    await createTask(baseInput({ title: "Yesterday", plannedDate: "2026-08-11" }));
    await createTask(
      baseInput({ title: "Yesterday done", status: "DONE", plannedDate: "2026-08-11" }),
    );
    await createTask(baseInput({ title: "Already today", plannedDate: "2026-08-12" }));

    const result = await carryOverdueForward({ to: "2026-08-12" });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe(2);

    const onTarget = await prisma.task.findMany({
      where: { plannedDate: "2026-08-12" },
    });
    expect(onTarget).toHaveLength(3);

    const stillDone = await prisma.task.findFirstOrThrow({
      where: { title: "Yesterday done" },
    });
    expect(stillDone.plannedDate).toBe("2026-08-11");
  });

  it("leaves future work untouched", async () => {
    await createTask(baseInput({ title: "Tomorrow", plannedDate: "2026-08-13" }));

    const result = await carryOverdueForward({ to: "2026-08-12" });
    if (result.ok) expect(result.data).toBe(0);

    expect(
      (await prisma.task.findFirstOrThrow({ where: { title: "Tomorrow" } }))
        .plannedDate,
    ).toBe("2026-08-13");
  });

  it("rejects an invalid target date", async () => {
    const result = await carryOverdueForward({ to: "nope" });
    expect(result.ok).toBe(false);
  });
});

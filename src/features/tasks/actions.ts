"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/constants";
import { todayKey } from "@/lib/date";
import type { ActionResult } from "@/lib/dto";
import { nextOccurrenceAfter } from "@/lib/recurrence";
import {
  carryForwardSchema,
  carryOverdueSchema,
  quickTaskSchema,
  scheduleTaskSchema,
  statusUpdateSchema,
  taskInputSchema,
  timeBlockSchema,
} from "@/lib/validation";

function refresh() {
  revalidatePath("/", "layout");
}

function fail(error: unknown): ActionResult<never> {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] ??= issue.message;
    }
    return {
      ok: false,
      error: error.issues[0]?.message ?? "Please check the highlighted fields.",
      fieldErrors,
    };
  }
  console.error("[opsday] action failed:", error);
  return {
    ok: false,
    error: "Something went wrong while saving. Please try again.",
  };
}

async function syncTags(taskId: string, tags: string[]) {
  const unique = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
  await prisma.taskTag.deleteMany({ where: { taskId } });
  for (const name of unique) {
    const tag = await prisma.tag.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    await prisma.taskTag.create({ data: { taskId, tagId: tag.id } });
  }
}

async function syncSubtasks(
  taskId: string,
  subtasks: { id?: string; title: string; done: boolean }[],
) {
  const keepIds = subtasks
    .map((subtask) => subtask.id)
    .filter((id): id is string => Boolean(id));

  await prisma.subtask.deleteMany({
    where: { taskId, ...(keepIds.length ? { id: { notIn: keepIds } } : {}) },
  });

  for (const [index, subtask] of subtasks.entries()) {
    if (subtask.id) {
      await prisma.subtask.update({
        where: { id: subtask.id },
        data: { title: subtask.title, done: subtask.done, sortOrder: index },
      });
    } else {
      await prisma.subtask.create({
        data: {
          taskId,
          title: subtask.title,
          done: subtask.done,
          sortOrder: index,
        },
      });
    }
  }
}

/** Creates the follow-up occurrence when a recurring task is completed. */
async function spawnNextOccurrence(taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { tags: { include: { tag: true } }, subtasks: true },
  });
  if (!task?.recurrenceRule) return;

  const anchor = task.plannedDate ?? todayKey();
  const next = nextOccurrenceAfter(task.recurrenceRule, anchor);
  if (!next) return;

  const existing = await prisma.task.findFirst({
    where: {
      title: task.title,
      recurrenceRule: task.recurrenceRule,
      plannedDate: next,
    },
  });
  if (existing) return;

  const created = await prisma.task.create({
    data: {
      title: task.title,
      description: task.description,
      status: "PLANNED",
      priority: task.priority,
      category: task.category,
      plannedDate: next,
      dueDate: task.dueDate,
      estimateMinutes: task.estimateMinutes,
      recurrenceRule: task.recurrenceRule,
      sortOrder: task.sortOrder,
    },
  });

  await syncTags(
    created.id,
    task.tags.map((link) => link.tag.name),
  );
  if (task.subtasks.length > 0) {
    await prisma.subtask.createMany({
      data: task.subtasks.map((subtask, index) => ({
        taskId: created.id,
        title: subtask.title,
        done: false,
        sortOrder: index,
      })),
    });
  }
}

export async function createTask(input: unknown): Promise<ActionResult<string>> {
  try {
    const values = taskInputSchema.parse(input);
    const isDone = values.status === "DONE";

    const task = await prisma.task.create({
      data: {
        title: values.title,
        description: values.description,
        status: values.status,
        priority: values.priority,
        category: values.category,
        plannedDate: values.plannedDate,
        dueDate: values.dueDate,
        estimateMinutes: values.estimateMinutes,
        actualMinutes: values.actualMinutes ?? null,
        blockedReason:
          values.status === "BLOCKED" ? values.blockedReason : null,
        recurrenceRule: values.recurrenceRule,
        completedAt: isDone ? new Date() : null,
      },
    });

    await syncTags(task.id, values.tags);
    await syncSubtasks(task.id, values.subtasks);

    refresh();
    return { ok: true, data: task.id, message: "Task created" };
  } catch (error) {
    return fail(error);
  }
}

export async function quickAddTask(input: unknown): Promise<ActionResult<string>> {
  try {
    const values = quickTaskSchema.parse(input);
    const task = await prisma.task.create({
      data: {
        title: values.title,
        category: values.category,
        priority: values.priority,
        plannedDate: values.plannedDate,
        estimateMinutes: values.estimateMinutes,
        status: values.plannedDate ? "PLANNED" : "BACKLOG",
      },
    });
    refresh();
    return { ok: true, data: task.id, message: "Task added" };
  } catch (error) {
    return fail(error);
  }
}

export async function updateTask(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const values = taskInputSchema.parse(input);
    const current = await prisma.task.findUnique({ where: { id } });
    if (!current) return { ok: false, error: "That task no longer exists." };

    const becameDone = values.status === "DONE" && current.status !== "DONE";
    const leftDone = values.status !== "DONE" && current.status === "DONE";

    await prisma.task.update({
      where: { id },
      data: {
        title: values.title,
        description: values.description,
        status: values.status,
        priority: values.priority,
        category: values.category,
        plannedDate: values.plannedDate,
        dueDate: values.dueDate,
        estimateMinutes: values.estimateMinutes,
        actualMinutes: values.actualMinutes ?? current.actualMinutes,
        blockedReason:
          values.status === "BLOCKED" ? values.blockedReason : null,
        recurrenceRule: values.recurrenceRule,
        completedAt: becameDone
          ? new Date()
          : leftDone
            ? null
            : current.completedAt,
      },
    });

    await syncTags(id, values.tags);
    await syncSubtasks(id, values.subtasks);
    if (becameDone) await spawnNextOccurrence(id);

    refresh();
    return { ok: true, message: "Task updated" };
  } catch (error) {
    return fail(error);
  }
}

export async function setTaskStatus(input: unknown): Promise<ActionResult> {
  try {
    const values = statusUpdateSchema.parse(input);
    const current = await prisma.task.findUnique({ where: { id: values.id } });
    if (!current) return { ok: false, error: "That task no longer exists." };

    const becameDone = values.status === "DONE" && current.status !== "DONE";

    await prisma.task.update({
      where: { id: values.id },
      data: {
        status: values.status,
        blockedReason:
          values.status === "BLOCKED"
            ? (values.blockedReason ?? current.blockedReason)
            : null,
        completedAt:
          values.status === "DONE" ? (current.completedAt ?? new Date()) : null,
        actualMinutes:
          values.status === "DONE"
            ? (current.actualMinutes ?? current.estimateMinutes)
            : current.actualMinutes,
      },
    });

    if (becameDone) await spawnNextOccurrence(values.id);

    refresh();
    return { ok: true, message: "Status updated" };
  } catch (error) {
    return fail(error);
  }
}

export async function toggleSubtask(
  id: string,
  done: boolean,
): Promise<ActionResult> {
  try {
    await prisma.subtask.update({ where: { id }, data: { done } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function duplicateTask(id: string): Promise<ActionResult<string>> {
  try {
    const task = await prisma.task.findUnique({
      where: { id },
      include: { tags: { include: { tag: true } }, subtasks: true },
    });
    if (!task) return { ok: false, error: "That task no longer exists." };

    const copy = await prisma.task.create({
      data: {
        title: `${task.title} (copy)`,
        description: task.description,
        status: "BACKLOG",
        priority: task.priority,
        category: task.category,
        plannedDate: task.plannedDate,
        dueDate: task.dueDate,
        estimateMinutes: task.estimateMinutes,
        recurrenceRule: task.recurrenceRule,
        sortOrder: task.sortOrder + 1,
      },
    });

    await syncTags(
      copy.id,
      task.tags.map((link) => link.tag.name),
    );
    if (task.subtasks.length > 0) {
      await prisma.subtask.createMany({
        data: task.subtasks.map((subtask, index) => ({
          taskId: copy.id,
          title: subtask.title,
          done: false,
          sortOrder: index,
        })),
      });
    }

    refresh();
    return { ok: true, data: copy.id, message: "Task duplicated" };
  } catch (error) {
    return fail(error);
  }
}

export async function archiveTask(id: string): Promise<ActionResult> {
  try {
    await prisma.task.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
    refresh();
    return { ok: true, message: "Task archived" };
  } catch (error) {
    return fail(error);
  }
}

export async function restoreTask(id: string): Promise<ActionResult> {
  try {
    await prisma.task.update({ where: { id }, data: { archivedAt: null } });
    refresh();
    return { ok: true, message: "Task restored" };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteTask(id: string): Promise<ActionResult> {
  try {
    await prisma.task.delete({ where: { id } });
    refresh();
    return { ok: true, message: "Task deleted" };
  } catch (error) {
    return fail(error);
  }
}

export async function scheduleTask(input: unknown): Promise<ActionResult> {
  try {
    const values = scheduleTaskSchema.parse(input);
    const current = await prisma.task.findUnique({ where: { id: values.id } });
    if (!current) return { ok: false, error: "That task no longer exists." };

    await prisma.task.update({
      where: { id: values.id },
      data: {
        plannedDate: values.plannedDate,
        sortOrder: values.sortOrder ?? current.sortOrder,
        status:
          values.plannedDate && current.status === "BACKLOG"
            ? "PLANNED"
            : current.status,
      },
    });

    refresh();
    return { ok: true, message: "Schedule updated" };
  } catch (error) {
    return fail(error);
  }
}

export async function reorderTasks(
  orderedIds: string[],
): Promise<ActionResult> {
  try {
    const ids = z.array(z.string().min(1)).max(200).parse(orderedIds);
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.task.update({ where: { id }, data: { sortOrder: index } }),
      ),
    );
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Explicit bulk move of unfinished work; never triggered automatically. */
export async function carryForwardTasks(
  input: unknown,
): Promise<ActionResult<number>> {
  try {
    const values = carryForwardSchema.parse(input);
    const open = await prisma.task.findMany({
      where: {
        plannedDate: values.from,
        archivedAt: null,
        status: { in: OPEN_STATUSES },
      },
      select: { id: true, carriedCount: true },
    });

    if (open.length === 0) {
      return { ok: true, data: 0, message: "No open tasks to carry forward" };
    }

    await prisma.$transaction(
      open.map((task) =>
        prisma.task.update({
          where: { id: task.id },
          data: {
            plannedDate: values.to,
            carriedCount: task.carriedCount + 1,
          },
        }),
      ),
    );

    refresh();
    return {
      ok: true,
      data: open.length,
      message: `Moved ${open.length} task${open.length === 1 ? "" : "s"} forward`,
    };
  } catch (error) {
    return fail(error);
  }
}

/** Moves every unfinished task left on earlier days onto the target day. */
export async function carryOverdueForward(
  input: unknown,
): Promise<ActionResult<number>> {
  try {
    const values = carryOverdueSchema.parse(input);
    const overdue = await prisma.task.findMany({
      where: {
        archivedAt: null,
        plannedDate: { lt: values.to, not: null },
        status: { in: OPEN_STATUSES },
      },
      select: { id: true, carriedCount: true },
    });

    if (overdue.length === 0) {
      return { ok: true, data: 0, message: "Nothing overdue to move" };
    }

    await prisma.$transaction(
      overdue.map((task) =>
        prisma.task.update({
          where: { id: task.id },
          data: {
            plannedDate: values.to,
            carriedCount: task.carriedCount + 1,
          },
        }),
      ),
    );

    refresh();
    return {
      ok: true,
      data: overdue.length,
      message: `Moved ${overdue.length} task${overdue.length === 1 ? "" : "s"} forward`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function saveTimeBlock(input: unknown): Promise<ActionResult> {
  try {
    const values = timeBlockSchema.parse(input);
    if (values.id) {
      await prisma.timeBlock.update({
        where: { id: values.id },
        data: {
          date: values.date,
          label: values.label,
          kind: values.kind,
          startMinute: values.startMinute,
          endMinute: values.endMinute,
          taskId: values.taskId,
        },
      });
    } else {
      await prisma.timeBlock.create({
        data: {
          date: values.date,
          label: values.label,
          kind: values.kind,
          startMinute: values.startMinute,
          endMinute: values.endMinute,
          taskId: values.taskId,
        },
      });
    }
    refresh();
    return { ok: true, message: "Time block saved" };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteTimeBlock(id: string): Promise<ActionResult> {
  try {
    await prisma.timeBlock.delete({ where: { id } });
    refresh();
    return { ok: true, message: "Time block removed" };
  } catch (error) {
    return fail(error);
  }
}

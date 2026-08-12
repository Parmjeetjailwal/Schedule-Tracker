import { prisma } from "@/lib/db";
import type { DayKey } from "@/lib/date";
import type { TaskDTO, TimeBlockDTO } from "@/lib/dto";
import { OPEN_STATUSES, PRIORITY_META } from "@/lib/constants";
import { toTaskDTO, toTimeBlockDTO } from "./mappers";
import type { z } from "zod";
import type { taskFilterSchema } from "@/lib/validation";

const taskInclude = {
  tags: { include: { tag: true } },
  subtasks: true,
} as const;

export type TaskFilters = z.output<typeof taskFilterSchema>;

export async function listTasks(filters: TaskFilters): Promise<TaskDTO[]> {
  const tasks = await prisma.task.findMany({
    where: {
      archivedAt: filters.archived ? { not: null } : null,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priority ? { priority: filters.priority } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.q
        ? {
            OR: [
              { title: { contains: filters.q } },
              { description: { contains: filters.q } },
            ],
          }
        : {}),
    },
    include: taskInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const mapped = tasks.map(toTaskDTO);

  const sorters: Record<TaskFilters["sort"], (a: TaskDTO, b: TaskDTO) => number> =
    {
      priority: (a, b) =>
        PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank ||
        a.sortOrder - b.sortOrder,
      due: (a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
      created: () => 0,
      title: (a, b) => a.title.localeCompare(b.title),
      status: (a, b) => a.status.localeCompare(b.status),
    };

  return mapped.sort(sorters[filters.sort]);
}

export async function getTask(id: string): Promise<TaskDTO | null> {
  const task = await prisma.task.findUnique({
    where: { id },
    include: taskInclude,
  });
  return task ? toTaskDTO(task) : null;
}

export async function getTasksForDay(date: DayKey): Promise<TaskDTO[]> {
  const tasks = await prisma.task.findMany({
    where: { plannedDate: date, archivedAt: null },
    include: taskInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return tasks.map(toTaskDTO);
}

export async function getTasksForRange(dates: DayKey[]): Promise<TaskDTO[]> {
  if (dates.length === 0) return [];
  const tasks = await prisma.task.findMany({
    where: { plannedDate: { in: dates }, archivedAt: null },
    include: taskInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return tasks.map(toTaskDTO);
}

/** Unscheduled, non-archived work available to pull into a day. */
export async function getUnscheduledTasks(): Promise<TaskDTO[]> {
  const tasks = await prisma.task.findMany({
    where: { plannedDate: null, archivedAt: null, status: { not: "DONE" } },
    include: taskInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return tasks.map(toTaskDTO);
}

/** Open tasks left behind on earlier days. */
export async function getOverdueTasks(before: DayKey): Promise<TaskDTO[]> {
  const tasks = await prisma.task.findMany({
    where: {
      archivedAt: null,
      plannedDate: { lt: before, not: null },
      status: { in: OPEN_STATUSES },
    },
    include: taskInclude,
    orderBy: [{ plannedDate: "asc" }, { sortOrder: "asc" }],
  });
  return tasks.map(toTaskDTO);
}

export async function getTasksCompletedOn(date: DayKey): Promise<TaskDTO[]> {
  const [year, month, day] = date.split("-").map(Number);
  const start = new Date(year, month - 1, day);
  const end = new Date(year, month - 1, day + 1);

  const tasks = await prisma.task.findMany({
    where: { completedAt: { gte: start, lt: end } },
    include: taskInclude,
    orderBy: { completedAt: "asc" },
  });
  return tasks.map(toTaskDTO);
}

export async function getTimeBlocksForDay(
  date: DayKey,
): Promise<TimeBlockDTO[]> {
  const blocks = await prisma.timeBlock.findMany({
    where: { date },
    include: { task: { select: { title: true, status: true } } },
    orderBy: { startMinute: "asc" },
  });
  return blocks.map(toTimeBlockDTO);
}

export async function getTimeBlocksForRange(
  dates: DayKey[],
): Promise<TimeBlockDTO[]> {
  if (dates.length === 0) return [];
  const blocks = await prisma.timeBlock.findMany({
    where: { date: { in: dates } },
    include: { task: { select: { title: true, status: true } } },
    orderBy: [{ date: "asc" }, { startMinute: "asc" }],
  });
  return blocks.map(toTimeBlockDTO);
}

export async function getCategories(): Promise<string[]> {
  const rows = await prisma.task.findMany({
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((row) => row.category);
}

export async function getTagNames(): Promise<string[]> {
  const tags = await prisma.tag.findMany({ orderBy: { name: "asc" } });
  return tags.map((tag) => tag.name);
}

export async function countArchivedTasks(): Promise<number> {
  return prisma.task.count({ where: { archivedAt: { not: null } } });
}

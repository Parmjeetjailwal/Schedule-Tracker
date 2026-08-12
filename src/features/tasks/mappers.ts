import { asTaskPriority, asTaskStatus, asTimeBlockKind } from "@/lib/coerce";
import type { SubtaskDTO, TaskDTO, TimeBlockDTO } from "@/lib/dto";
import type { MetricTask } from "@/lib/metrics";

interface RawSubtask {
  id: string;
  title: string;
  done: boolean;
  sortOrder: number;
}

interface RawTask {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  category: string;
  plannedDate: string | null;
  dueDate: string | null;
  estimateMinutes: number;
  actualMinutes: number | null;
  blockedReason: string | null;
  recurrenceRule: string | null;
  completedAt: Date | null;
  archivedAt: Date | null;
  carriedCount: number;
  sortOrder: number;
  tags?: { tag: { name: string } }[];
  subtasks?: RawSubtask[];
}

export function toTaskDTO(task: RawTask): TaskDTO {
  const subtasks: SubtaskDTO[] = (task.subtasks ?? [])
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ id, title, done }) => ({ id, title, done }));

  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: asTaskStatus(task.status),
    priority: asTaskPriority(task.priority),
    category: task.category,
    plannedDate: task.plannedDate,
    dueDate: task.dueDate,
    estimateMinutes: task.estimateMinutes,
    actualMinutes: task.actualMinutes,
    blockedReason: task.blockedReason,
    recurrenceRule: task.recurrenceRule,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    archivedAt: task.archivedAt ? task.archivedAt.toISOString() : null,
    carriedCount: task.carriedCount,
    sortOrder: task.sortOrder,
    tags: (task.tags ?? []).map((link) => link.tag.name),
    subtasks,
  };
}

export function toMetricTask(task: TaskDTO): MetricTask {
  return {
    id: task.id,
    status: task.status,
    priority: task.priority,
    category: task.category,
    plannedDate: task.plannedDate,
    estimateMinutes: task.estimateMinutes,
    actualMinutes: task.actualMinutes,
    completedAt: task.completedAt ? new Date(task.completedAt) : null,
    carriedCount: task.carriedCount,
  };
}

interface RawTimeBlock {
  id: string;
  date: string;
  label: string;
  kind: string;
  startMinute: number;
  endMinute: number;
  taskId: string | null;
  task?: { title: string; status: string } | null;
}

export function toTimeBlockDTO(block: RawTimeBlock): TimeBlockDTO {
  return {
    id: block.id,
    date: block.date,
    label: block.label,
    kind: asTimeBlockKind(block.kind),
    startMinute: block.startMinute,
    endMinute: block.endMinute,
    taskId: block.taskId,
    taskTitle: block.task?.title ?? null,
    taskStatus: block.task ? asTaskStatus(block.task.status) : null,
  };
}

import type { TaskPriority, TaskStatus, TimeBlockKind } from "@/lib/constants";
import type { DayKey } from "@/lib/date";

/** Plain shapes passed from server components into client components. */

export interface SubtaskDTO {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskDTO {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  plannedDate: DayKey | null;
  dueDate: DayKey | null;
  estimateMinutes: number;
  actualMinutes: number | null;
  blockedReason: string | null;
  recurrenceRule: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  carriedCount: number;
  sortOrder: number;
  tags: string[];
  subtasks: SubtaskDTO[];
}

export interface TimeBlockDTO {
  id: string;
  date: DayKey;
  label: string;
  kind: TimeBlockKind;
  startMinute: number;
  endMinute: number;
  taskId: string | null;
  taskTitle: string | null;
  taskStatus: TaskStatus | null;
}

export interface DailyLogDTO {
  date: DayKey;
  topFocus: string | null;
  accomplishments: string | null;
  blockers: string | null;
  decisions: string | null;
  notes: string | null;
  handoff: string | null;
  updatedAt: string | null;
}

export interface PreferencesDTO {
  workdayStartMinute: number;
  workdayEndMinute: number;
  weekStartsOn: number;
  defaultView: string;
  theme: "light" | "dark";
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

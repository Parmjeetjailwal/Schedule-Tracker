import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TIME_BLOCK_KINDS,
  type TaskPriority,
  type TaskStatus,
  type TimeBlockKind,
} from "./constants";

/**
 * SQLite stores these columns as plain strings, so values coming out of the
 * database are narrowed here before the rest of the app treats them as unions.
 */

export function asTaskStatus(value: string): TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value)
    ? (value as TaskStatus)
    : "BACKLOG";
}

export function asTaskPriority(value: string): TaskPriority {
  return (TASK_PRIORITIES as readonly string[]).includes(value)
    ? (value as TaskPriority)
    : "P2";
}

export function asTimeBlockKind(value: string): TimeBlockKind {
  return (TIME_BLOCK_KINDS as readonly string[]).includes(value)
    ? (value as TimeBlockKind)
    : "FOCUS";
}

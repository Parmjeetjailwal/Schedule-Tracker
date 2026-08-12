export const TASK_STATUSES = [
  "BACKLOG",
  "PLANNED",
  "IN_PROGRESS",
  "BLOCKED",
  "DONE",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const OPEN_STATUSES: TaskStatus[] = [
  "BACKLOG",
  "PLANNED",
  "IN_PROGRESS",
  "BLOCKED",
];

export const STATUS_META: Record<
  TaskStatus,
  { label: string; code: string; className: string; dot: string }
> = {
  BACKLOG: {
    label: "Backlog",
    code: "BKL",
    className: "border-transparent bg-panel-alt text-muted",
    dot: "bg-muted",
  },
  PLANNED: {
    label: "Planned",
    code: "PLN",
    className: "border-transparent bg-accent-soft text-accent",
    dot: "bg-accent",
  },
  IN_PROGRESS: {
    label: "In Progress",
    code: "WIP",
    className: "border-transparent bg-orange-soft text-orange",
    dot: "bg-orange",
  },
  BLOCKED: {
    label: "Blocked",
    code: "BLK",
    className: "border-transparent bg-red-soft text-red",
    dot: "bg-red",
  },
  DONE: {
    label: "Done",
    code: "DNE",
    className: "border-transparent bg-green-soft text-green",
    dot: "bg-green",
  },
};

export const TASK_PRIORITIES = ["P0", "P1", "P2", "P3"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; className: string; rank: number }
> = {
  P0: {
    label: "P0 Critical",
    className: "border-transparent bg-red text-white",
    rank: 0,
  },
  P1: {
    label: "P1 High",
    className: "border-transparent bg-orange-soft text-orange",
    rank: 1,
  },
  P2: {
    label: "P2 Normal",
    className: "border-transparent bg-panel-alt text-muted",
    rank: 2,
  },
  P3: {
    label: "P3 Low",
    className: "border-transparent bg-panel-alt text-muted",
    rank: 3,
  },
};

export const TASK_CATEGORIES = [
  "Incident",
  "Change",
  "Maintenance",
  "Follow-up",
  "Documentation",
  "Learning",
  "Personal",
] as const;

export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TIME_BLOCK_KINDS = [
  "FOCUS",
  "OPS",
  "MEETING",
  "ADMIN",
  "BREAK",
] as const;

export type TimeBlockKind = (typeof TIME_BLOCK_KINDS)[number];

export const TIME_BLOCK_META: Record<
  TimeBlockKind,
  { label: string; className: string; bar: string }
> = {
  FOCUS: {
    label: "Focus",
    className: "border-transparent bg-accent-soft",
    bar: "bg-accent",
  },
  OPS: {
    label: "Ops",
    className: "border-transparent bg-orange-soft",
    bar: "bg-orange",
  },
  MEETING: {
    label: "Meeting",
    className: "border-transparent bg-panel-alt",
    bar: "bg-ink",
  },
  ADMIN: {
    label: "Admin",
    className: "border-transparent bg-panel-alt",
    bar: "bg-muted",
  },
  BREAK: {
    label: "Break",
    className: "border-transparent bg-green-soft",
    bar: "bg-green",
  },
};

export const DEFAULT_PREFERENCES = {
  workdayStartMinute: 540,
  workdayEndMinute: 1080,
  weekStartsOn: 1,
  defaultView: "today",
  theme: "light",
} as const;

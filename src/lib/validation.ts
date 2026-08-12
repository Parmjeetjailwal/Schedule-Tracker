import { z } from "zod";
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TIME_BLOCK_KINDS,
} from "./constants";
import { isDayKey } from "./date";
import { isValidRecurrence } from "./recurrence";

export const dayKeySchema = z
  .string()
  .refine(isDayKey, "Use a valid calendar date");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((value) => (value ? value : null))
    .nullable();

const optionalDay = dayKeySchema
  .or(z.literal(""))
  .optional()
  .transform((value) => (value ? value : null))
  .nullable();

export const recurrenceSchema = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() ? value.trim() : null))
  .nullable()
  .refine(
    (value) => value === null || isValidRecurrence(value),
    "Unsupported recurrence rule",
  );

export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(160, "Keep the title under 160 characters"),
  description: optionalText(2000),
  status: z.enum(TASK_STATUSES).default("BACKLOG"),
  priority: z.enum(TASK_PRIORITIES).default("P2"),
  category: z.string().trim().min(1, "Category is required").max(40),
  plannedDate: optionalDay,
  dueDate: optionalDay,
  estimateMinutes: z.coerce
    .number()
    .int("Use whole minutes")
    .min(0, "Cannot be negative")
    .max(1440, "Keep estimates within a single day")
    .default(30),
  actualMinutes: z.coerce
    .number()
    .int()
    .min(0)
    .max(1440)
    .optional()
    .nullable(),
  blockedReason: optionalText(280),
  recurrenceRule: recurrenceSchema,
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(8, "Up to 8 tags")
    .optional()
    .default([]),
  subtasks: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().trim().min(1).max(160),
        done: z.boolean().default(false),
      }),
    )
    .max(20, "Up to 20 subtasks")
    .optional()
    .default([]),
});

export type TaskInput = z.input<typeof taskInputSchema>;
export type TaskValues = z.output<typeof taskInputSchema>;

export const quickTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  category: z.string().trim().min(1).max(40).default("Personal"),
  priority: z.enum(TASK_PRIORITIES).default("P2"),
  plannedDate: optionalDay,
  estimateMinutes: z.coerce.number().int().min(0).max(1440).default(30),
});

export const statusUpdateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(TASK_STATUSES),
  blockedReason: optionalText(280),
});

export const scheduleTaskSchema = z.object({
  id: z.string().min(1),
  plannedDate: optionalDay,
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const timeBlockSchema = z
  .object({
    id: z.string().optional(),
    date: dayKeySchema,
    label: z.string().trim().min(1, "Label is required").max(120),
    kind: z.enum(TIME_BLOCK_KINDS).default("FOCUS"),
    startMinute: z.coerce.number().int().min(0).max(1439),
    endMinute: z.coerce.number().int().min(1).max(1440),
    taskId: z
      .string()
      .optional()
      .transform((value) => (value ? value : null))
      .nullable(),
  })
  .refine((value) => value.endMinute > value.startMinute, {
    message: "End time must be after the start time",
    path: ["endMinute"],
  });

export const carryForwardSchema = z.object({
  from: dayKeySchema,
  to: dayKeySchema,
});

export const carryOverdueSchema = z.object({
  to: dayKeySchema,
});

export const dailyLogSchema = z.object({
  date: dayKeySchema,
  topFocus: optionalText(200),
  accomplishments: optionalText(4000),
  blockers: optionalText(4000),
  decisions: optionalText(4000),
  notes: optionalText(4000),
  handoff: optionalText(4000),
});

export const preferencesSchema = z
  .object({
    workdayStartMinute: z.coerce.number().int().min(0).max(1439),
    workdayEndMinute: z.coerce.number().int().min(1).max(1440),
    weekStartsOn: z.coerce.number().int().min(0).max(6),
    defaultView: z.enum([
      "today",
      "planner",
      "tasks",
      "daily-log",
      "insights",
    ]),
    theme: z.enum(["light", "dark"]),
  })
  .refine((value) => value.workdayEndMinute > value.workdayStartMinute, {
    message: "The workday must end after it starts",
    path: ["workdayEndMinute"],
  });

export const taskFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  category: z.string().trim().max(40).optional(),
  sort: z
    .enum(["priority", "due", "created", "title", "status"])
    .default("priority"),
  view: z.enum(["board", "table"]).default("board"),
  archived: z
    .union([z.literal("true"), z.literal("false")])
    .default("false")
    .transform((value) => value === "true"),
});

export const CATEGORY_OPTIONS = [...TASK_CATEGORIES];

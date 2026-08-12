import { z } from "zod";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";

/**
 * UI-facing schema. Fields stay as plain strings/numbers so React Hook Form
 * types line up; values are mapped to the server schema on submit.
 */
export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(160, "Keep the title under 160 characters"),
  description: z.string().max(2000, "Keep notes under 2000 characters"),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  category: z.string().trim().min(1, "Category is required").max(40),
  plannedDate: z.string(),
  dueDate: z.string(),
  estimateMinutes: z
    .number({ invalid_type_error: "Enter minutes as a number" })
    .int("Use whole minutes")
    .min(0, "Cannot be negative")
    .max(1440, "Keep estimates within a single day"),
  actualMinutes: z.string(),
  blockedReason: z.string().max(280, "Keep the reason short"),
  recurrenceRule: z.string(),
  tagsText: z.string().max(200),
  subtasks: z.array(
    z.object({
      id: z.string().optional(),
      title: z.string().trim().min(1, "Subtask needs a title").max(160),
      done: z.boolean(),
    }),
  ),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export function parseTags(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ].slice(0, 8);
}

export function toServerPayload(values: TaskFormValues) {
  const actual = values.actualMinutes.trim();
  return {
    title: values.title,
    description: values.description.trim() || undefined,
    status: values.status,
    priority: values.priority,
    category: values.category,
    plannedDate: values.plannedDate || undefined,
    dueDate: values.dueDate || undefined,
    estimateMinutes: values.estimateMinutes,
    actualMinutes: actual ? Number(actual) : null,
    blockedReason: values.blockedReason.trim() || undefined,
    recurrenceRule: values.recurrenceRule || undefined,
    tags: parseTags(values.tagsText),
    subtasks: values.subtasks,
  };
}

"use client";

import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/label";
import { Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PRIORITY_META,
  STATUS_META,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/constants";
import { RECURRENCE_PRESETS } from "@/lib/recurrence";
import type { TaskDTO } from "@/lib/dto";
import { createTask, updateTask } from "../actions";
import {
  taskFormSchema,
  toServerPayload,
  type TaskFormValues,
} from "../form-schema";

function toFormValues(
  task: TaskDTO | null,
  defaultDate?: string,
): TaskFormValues {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? (defaultDate ? "PLANNED" : "BACKLOG"),
    priority: task?.priority ?? "P2",
    category: task?.category ?? "Incident",
    plannedDate: task?.plannedDate ?? defaultDate ?? "",
    dueDate: task?.dueDate ?? "",
    estimateMinutes: task?.estimateMinutes ?? 30,
    actualMinutes:
      task?.actualMinutes === null || task?.actualMinutes === undefined
        ? ""
        : String(task.actualMinutes),
    blockedReason: task?.blockedReason ?? "",
    recurrenceRule: task?.recurrenceRule ?? "",
    tagsText: (task?.tags ?? []).join(", "),
    subtasks: task?.subtasks ?? [],
  };
}

export function TaskDialog({
  open,
  onOpenChange,
  task = null,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: TaskDTO | null;
  defaultDate?: string;
}) {
  const [pending, setPending] = React.useState(false);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: toFormValues(task, defaultDate),
  });

  const subtasks = useFieldArray({ control: form.control, name: "subtasks" });
  const status = form.watch("status");

  React.useEffect(() => {
    if (open) form.reset(toFormValues(task, defaultDate));
    // Re-seeding only when the dialog opens keeps in-progress edits intact.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);

  async function onSubmit(values: TaskFormValues) {
    setPending(true);
    const payload = toServerPayload(values);
    const result = task
      ? await updateTask(task.id, payload)
      : await createTask(payload);
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(result.message ?? "Saved");
    onOpenChange(false);
  }

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" aria-describedby={undefined}>
        <DialogHeader
          title={task ? "Update task" : "Create task"}
          description={
            task
              ? "Changes apply immediately across every view."
              : "Capture the work, then schedule it from Today or the Planner."
          }
        />

        <form onSubmit={form.handleSubmit(onSubmit)} className="contents">
          <DialogBody className="space-y-4">
            <Field label="Title" htmlFor="task-title" error={errors.title?.message}>
              <Input id="task-title" autoFocus {...form.register("title")} />
            </Field>

            <Field
              label="Description"
              htmlFor="task-description"
              error={errors.description?.message}
            >
              <Textarea
                id="task-description"
                rows={3}
                placeholder="Context, links, or the definition of done."
                {...form.register("description")}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Status" htmlFor="task-status">
                <Select
                  value={status}
                  onValueChange={(value) =>
                    form.setValue("status", value as TaskFormValues["status"])
                  }
                >
                  <SelectTrigger id="task-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_STATUSES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {STATUS_META[value].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Priority" htmlFor="task-priority">
                <Select
                  value={form.watch("priority")}
                  onValueChange={(value) =>
                    form.setValue("priority", value as TaskFormValues["priority"])
                  }
                >
                  <SelectTrigger id="task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_PRIORITIES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {PRIORITY_META[value].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field
                label="Category"
                htmlFor="task-category"
                error={errors.category?.message}
              >
                <Select
                  value={form.watch("category")}
                  onValueChange={(value) => form.setValue("category", value)}
                >
                  <SelectTrigger id="task-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_CATEGORIES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {status === "BLOCKED" ? (
              <Field
                label="Blocked reason"
                htmlFor="task-blocked"
                error={errors.blockedReason?.message}
                hint="Shown on Today so the blocker stays visible."
              >
                <Input id="task-blocked" {...form.register("blockedReason")} />
              </Field>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Planned date" htmlFor="task-planned">
                <Input
                  id="task-planned"
                  type="date"
                  {...form.register("plannedDate")}
                />
              </Field>
              <Field label="Due date" htmlFor="task-due">
                <Input id="task-due" type="date" {...form.register("dueDate")} />
              </Field>
              <Field
                label="Estimate (min)"
                htmlFor="task-estimate"
                error={errors.estimateMinutes?.message}
              >
                <Input
                  id="task-estimate"
                  type="number"
                  min={0}
                  max={1440}
                  step={5}
                  {...form.register("estimateMinutes", { valueAsNumber: true })}
                />
              </Field>
              <Field
                label="Actual (min)"
                htmlFor="task-actual"
                hint="Optional"
              >
                <Input
                  id="task-actual"
                  type="number"
                  min={0}
                  max={1440}
                  step={5}
                  {...form.register("actualMinutes")}
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Repeats" htmlFor="task-recurrence">
                <Select
                  value={form.watch("recurrenceRule")}
                  onValueChange={(value) =>
                    form.setValue("recurrenceRule", value === "none" ? "" : value)
                  }
                >
                  <SelectTrigger id="task-recurrence">
                    <SelectValue placeholder="Does not repeat" />
                  </SelectTrigger>
                  <SelectContent>
                    {RECURRENCE_PRESETS.map((preset) => (
                      <SelectItem
                        key={preset.value || "none"}
                        value={preset.value || "none"}
                      >
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field
                label="Tags"
                htmlFor="task-tags"
                hint="Comma separated, up to 8."
                error={errors.tagsText?.message}
              >
                <Input
                  id="task-tags"
                  placeholder="on-call, security"
                  {...form.register("tagsText")}
                />
              </Field>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label>Subtasks</Label>
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() =>
                    subtasks.append({ title: "", done: false })
                  }
                >
                  <Plus />
                  Add step
                </Button>
              </div>

              {subtasks.fields.length === 0 ? (
                <p className="rounded-[8px] border border-dashed border-line px-3 py-2.5 text-[12px] text-muted">
                  No steps yet. Break the task down if it spans more than one sitting.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {subtasks.fields.map((field, index) => (
                    <li key={field.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={form.watch(`subtasks.${index}.done`)}
                        onCheckedChange={(checked) =>
                          form.setValue(
                            `subtasks.${index}.done`,
                            checked === true,
                          )
                        }
                        aria-label={`Mark step ${index + 1} complete`}
                      />
                      <Input
                        aria-label={`Step ${index + 1} title`}
                        className="h-8 flex-1"
                        {...form.register(`subtasks.${index}.title`)}
                      />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove step ${index + 1}`}
                        onClick={() => subtasks.remove(index)}
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.subtasks?.message ? (
                <p role="alert" className="mt-1 text-[12px] text-red">
                  {errors.subtasks.message}
                </p>
              ) : null}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={pending}
              className="min-w-28"
            >
              {pending ? <Loader2 className="animate-spin" /> : null}
              {task ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

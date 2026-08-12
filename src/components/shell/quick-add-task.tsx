"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { TASK_CATEGORIES, TASK_PRIORITIES, PRIORITY_META } from "@/lib/constants";
import { todayKey } from "@/lib/date";
import { quickTaskSchema } from "@/lib/validation";
import { quickAddTask } from "@/features/tasks/actions";

type QuickValues = z.input<typeof quickTaskSchema>;

/**
 * Global quick-add. Opens with the "n" shortcut or the toolbar button so a task
 * can be captured from any page without losing context.
 */
export function QuickAddTask() {
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const form = useForm<QuickValues>({
    resolver: zodResolver(quickTaskSchema),
    defaultValues: {
      title: "",
      category: "Incident",
      priority: "P2",
      plannedDate: todayKey(),
      estimateMinutes: 30,
    },
  });

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "n" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      setOpen(true);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function onSubmit(values: QuickValues) {
    setPending(true);
    const result = await quickAddTask(values);
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(result.message ?? "Task added");
    form.reset({
      title: "",
      category: values.category,
      priority: values.priority,
      plannedDate: values.plannedDate,
      estimateMinutes: values.estimateMinutes,
    });
    setOpen(false);
  }

  return (
    <>
      <Tooltip label="Quick add — press N">
        <Button
          variant="primary"
          size="sm"
          onClick={() => setOpen(true)}
          className="gap-1.5"
        >
          <Plus />
          <span className="hidden sm:inline">Quick add</span>
          <span className="sr-only sm:hidden">Quick add task</span>
        </Button>
      </Tooltip>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader
            title="Capture a task"
            description="Drop it into today or leave the date empty for the backlog."
          />
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DialogBody className="space-y-3">
              <Field
                label="Title"
                htmlFor="quick-title"
                error={form.formState.errors.title?.message}
              >
                <Input
                  id="quick-title"
                  autoFocus
                  placeholder="e.g. Review overnight alert backlog"
                  {...form.register("title")}
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Category" htmlFor="quick-category">
                  <Select
                    value={form.watch("category")}
                    onValueChange={(value) => form.setValue("category", value)}
                  >
                    <SelectTrigger id="quick-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Priority" htmlFor="quick-priority">
                  <Select
                    value={form.watch("priority")}
                    onValueChange={(value) =>
                      form.setValue(
                        "priority",
                        value as (typeof TASK_PRIORITIES)[number],
                      )
                    }
                  >
                    <SelectTrigger id="quick-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_PRIORITIES.map((priority) => (
                        <SelectItem key={priority} value={priority}>
                          {PRIORITY_META[priority].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field
                  label="Planned date"
                  htmlFor="quick-date"
                  hint="Leave empty to send it to the backlog."
                >
                  <Input id="quick-date" type="date" {...form.register("plannedDate")} />
                </Field>

                <Field
                  label="Estimate (minutes)"
                  htmlFor="quick-estimate"
                  error={form.formState.errors.estimateMinutes?.message}
                >
                  <Input
                    id="quick-estimate"
                    type="number"
                    min={0}
                    max={1440}
                    step={5}
                    {...form.register("estimateMinutes")}
                  />
                </Field>
              </div>
            </DialogBody>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={pending}
                className="min-w-28"
              >
                {pending ? <Loader2 className="animate-spin" /> : <Plus />}
                Add task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

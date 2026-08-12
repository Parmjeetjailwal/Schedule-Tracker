"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TIME_BLOCK_KINDS, TIME_BLOCK_META } from "@/lib/constants";
import { minutesToTime, timeToMinutes, type DayKey } from "@/lib/date";
import type { TaskDTO, TimeBlockDTO } from "@/lib/dto";
import { deleteTimeBlock, saveTimeBlock } from "@/features/tasks/actions";

const NO_TASK = "none";

const blockFormSchema = z
  .object({
    label: z.string().trim().min(1, "Label is required").max(120),
    kind: z.enum(TIME_BLOCK_KINDS),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    taskId: z.string(),
  })
  .refine(
    (values) => timeToMinutes(values.endTime) > timeToMinutes(values.startTime),
    { message: "End time must be after the start time", path: ["endTime"] },
  );

type BlockFormValues = z.infer<typeof blockFormSchema>;

export function TimeBlockDialog({
  open,
  onOpenChange,
  date,
  block,
  tasks,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: DayKey;
  block: TimeBlockDTO | null;
  tasks: TaskDTO[];
}) {
  const [pending, setPending] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);

  const form = useForm<BlockFormValues>({
    resolver: zodResolver(blockFormSchema),
    defaultValues: {
      label: "",
      kind: "FOCUS",
      startTime: "09:00",
      endTime: "10:00",
      taskId: NO_TASK,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    form.reset({
      label: block?.label ?? "",
      kind: block?.kind ?? "FOCUS",
      startTime: minutesToTime(block?.startMinute ?? 540),
      endTime: minutesToTime(block?.endMinute ?? 600),
      taskId: block?.taskId ?? NO_TASK,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, block?.id]);

  async function onSubmit(values: BlockFormValues) {
    setPending(true);
    const result = await saveTimeBlock({
      id: block?.id,
      date,
      label: values.label,
      kind: values.kind,
      startMinute: timeToMinutes(values.startTime),
      endMinute: timeToMinutes(values.endTime),
      taskId: values.taskId === NO_TASK ? undefined : values.taskId,
    });
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message ?? "Saved");
    onOpenChange(false);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader
            title={block ? "Update time block" : "Add time block"}
            description="Shape the day into focus, ops, and recovery windows."
          />
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DialogBody className="space-y-3">
              <Field
                label="Label"
                htmlFor="block-label"
                error={form.formState.errors.label?.message}
              >
                <Input
                  id="block-label"
                  autoFocus
                  placeholder="e.g. Deep work block"
                  {...form.register("label")}
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Kind" htmlFor="block-kind">
                  <Select
                    value={form.watch("kind")}
                    onValueChange={(value) =>
                      form.setValue("kind", value as BlockFormValues["kind"])
                    }
                  >
                    <SelectTrigger id="block-kind">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_BLOCK_KINDS.map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {TIME_BLOCK_META[kind].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field
                  label="Start"
                  htmlFor="block-start"
                  error={form.formState.errors.startTime?.message}
                >
                  <Input id="block-start" type="time" {...form.register("startTime")} />
                </Field>

                <Field
                  label="End"
                  htmlFor="block-end"
                  error={form.formState.errors.endTime?.message}
                >
                  <Input id="block-end" type="time" {...form.register("endTime")} />
                </Field>
              </div>

              <Field
                label="Linked task"
                htmlFor="block-task"
                hint="Optional. Links the block to work planned for this day."
              >
                <Select
                  value={form.watch("taskId")}
                  onValueChange={(value) => form.setValue("taskId", value)}
                >
                  <SelectTrigger id="block-task">
                    <SelectValue placeholder="No linked task" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_TASK}>No linked task</SelectItem>
                    {tasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </DialogBody>

            <DialogFooter className="justify-between">
              <div>
                {block ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red"
                    onClick={() => setConfirmingDelete(true)}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={pending}
                  className="min-w-24"
                >
                  {pending ? <Loader2 className="animate-spin" /> : null}
                  Save block
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Remove this time block?"
        description="The block will be deleted. Linked tasks are not affected."
        confirmLabel="Remove block"
        onConfirm={async () => {
          const result = await deleteTimeBlock(block!.id);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(result.message ?? "Removed");
          onOpenChange(false);
        }}
      />
    </>
  );
}

"use client";

import * as React from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge, Dot } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  PRIORITY_META,
  STATUS_META,
  type TaskStatus,
} from "@/lib/constants";
import { formatDayKey, formatDuration } from "@/lib/date";
import type { TaskDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";
import { setTaskStatus, toggleSubtask } from "../actions";
import { TaskActionsMenu } from "./task-actions-menu";
import { TaskDialog } from "./task-dialog";

export function TaskRow({
  task,
  showPlannedDate = false,
  handle,
  className,
}: {
  task: TaskDTO;
  showPlannedDate?: boolean;
  handle?: React.ReactNode;
  className?: string;
}) {
  const [editing, setEditing] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  // Optimistic status; cleared once the server response lands.
  const [optimisticStatus, setOptimisticStatus] =
    React.useState<TaskStatus | null>(null);

  const status = optimisticStatus ?? task.status;
  const isDone = status === "DONE";
  const statusMeta = STATUS_META[status];
  const priorityMeta = PRIORITY_META[task.priority];
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.done).length;

  function changeStatus(next: TaskStatus) {
    const previous = task.status;
    setOptimisticStatus(next);

    startTransition(async () => {
      const result = await setTaskStatus({ id: task.id, status: next });
      setOptimisticStatus(null);

      if (!result.ok) {
        // Roll back and explain, so the row never shows an unsaved state.
        setOptimisticStatus(previous);
        window.setTimeout(() => setOptimisticStatus(null), 0);
        toast.error(result.error);
        return;
      }

      if (next === "DONE" && task.recurrenceRule) {
        toast.success("Completed. Next occurrence scheduled.");
      }
    });
  }

  return (
    <>
      <div
        className={cn(
          "group relative flex items-start gap-3 border-b border-line px-5 py-3.5 transition-colors last:border-b-0 hover:bg-panel-alt/60",
          isDone && "opacity-65",
          className,
        )}
        data-testid="task-row"
        data-task-status={status}
      >
        {handle}

        <Checkbox
          checked={isDone}
          disabled={pending}
          onCheckedChange={(checked) =>
            changeStatus(checked === true ? "DONE" : "PLANNED")
          }
          aria-label={
            isDone ? `Reopen ${task.title}` : `Complete ${task.title}`
          }
          className={cn("mt-0.5", isDone && "animate-pop")}
        />

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={cn(
                "min-w-0 flex-1 truncate text-left text-[14px] font-medium text-ink transition-colors hover:text-accent",
                isDone && "text-muted line-through",
              )}
            >
              {task.title}
            </button>

            <span className="metric shrink-0 text-[13px] text-muted">
              {formatDuration(task.actualMinutes ?? task.estimateMinutes)}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Badge className={priorityMeta.className}>{task.priority}</Badge>
            <Badge className={statusMeta.className}>
              <Dot className={statusMeta.dot} />
              {statusMeta.label}
            </Badge>
            <span className="text-[13px] text-muted">{task.category}</span>

            {showPlannedDate && task.plannedDate ? (
              <span className="text-[13px] text-muted">
                {formatDayKey(task.plannedDate, "d MMM")}
              </span>
            ) : null}

            {task.dueDate ? (
              <span className="text-[13px] font-medium text-orange">
                Due {formatDayKey(task.dueDate, "d MMM")}
              </span>
            ) : null}

            {task.carriedCount > 0 ? (
              <Badge className="border-transparent bg-orange-soft text-orange">
                Carried ×{task.carriedCount}
              </Badge>
            ) : null}

            {task.recurrenceRule ? (
              <Badge className="border-transparent bg-panel-alt text-muted">
                Repeats
              </Badge>
            ) : null}

            {task.subtasks.length > 0 ? (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                className="text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Steps {doneSubtasks}/{task.subtasks.length}
              </button>
            ) : null}

            {task.tags.map((tag) => (
              <span
                key={tag}
                className="text-[13px] text-muted before:content-['#']"
              >
                {tag}
              </span>
            ))}
          </div>

          {status === "BLOCKED" && task.blockedReason ? (
            <p className="mt-1.5 border-l-2 border-red pl-2 text-[12px] leading-snug text-red">
              {task.blockedReason}
            </p>
          ) : null}

          {expanded && task.subtasks.length > 0 ? (
            <ul className="mt-2 space-y-1 border-l border-line pl-2.5">
              {task.subtasks.map((subtask) => (
                <li key={subtask.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={subtask.done}
                    aria-label={subtask.title}
                    onCheckedChange={(checked) =>
                      startTransition(async () => {
                        const result = await toggleSubtask(
                          subtask.id,
                          checked === true,
                        );
                        if (!result.ok) toast.error(result.error);
                      })
                    }
                  />
                  <span
                    className={cn(
                      "text-[12px] text-ink",
                      subtask.done && "text-muted line-through",
                    )}
                  >
                    {subtask.title}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {pending ? (
            <Loader2
              aria-hidden="true"
              className="size-3.5 animate-spin text-muted"
            />
          ) : null}

          <TaskActionsMenu
            task={task}
            onStatusChange={changeStatus}
            onEdit={() => setEditing(true)}
          />
        </div>
      </div>

      <TaskDialog open={editing} onOpenChange={setEditing} task={task} />
    </>
  );
}

export function ReopenButton({ taskId }: { taskId: string }) {
  const [pending, startTransition] = React.useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setTaskStatus({ id: taskId, status: "PLANNED" });
          if (!result.ok) toast.error(result.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <RotateCcw />}
      Reopen
    </Button>
  );
}

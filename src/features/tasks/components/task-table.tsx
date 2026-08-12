"use client";

import * as React from "react";
import { toast } from "sonner";
import { Badge, Dot } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  PRIORITY_META,
  STATUS_META,
  type TaskStatus,
} from "@/lib/constants";
import { formatDayKey, formatDuration } from "@/lib/date";
import type { TaskDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";
import { setTaskStatus } from "../actions";
import { TaskActionsMenu } from "./task-actions-menu";
import { TaskDialog } from "./task-dialog";

function TableRow({ task }: { task: TaskDTO }) {
  const [editing, setEditing] = React.useState(false);
  const [optimisticStatus, setOptimisticStatus] =
    React.useState<TaskStatus | null>(null);
  const [, startTransition] = React.useTransition();

  const status = optimisticStatus ?? task.status;
  const isDone = status === "DONE";

  function changeStatus(next: TaskStatus) {
    setOptimisticStatus(next);
    startTransition(async () => {
      const result = await setTaskStatus({ id: task.id, status: next });
      setOptimisticStatus(null);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <tr className="border-b border-line last:border-b-0 hover:bg-panel-alt">
      <td className="w-8 px-2 py-1.5 align-middle">
        <Checkbox
          checked={isDone}
          onCheckedChange={(checked) =>
            changeStatus(checked === true ? "DONE" : "PLANNED")
          }
          aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
        />
      </td>
      <td className="min-w-56 px-2 py-1.5">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className={cn(
            "block max-w-full truncate text-left text-[13px] font-medium text-ink hover:text-accent",
            isDone && "text-muted line-through",
          )}
        >
          {task.title}
        </button>
        {task.tags.length > 0 ? (
          <span className="mt-0.5 block truncate text-[13px] text-muted">
            {task.tags.map((tag) => `#${tag}`).join(" ")}
          </span>
        ) : null}
      </td>
      <td className="whitespace-nowrap px-2 py-1.5">
        <Badge className={STATUS_META[status].className}>
          <Dot className={STATUS_META[status].dot} />
          {STATUS_META[status].label}
        </Badge>
      </td>
      <td className="whitespace-nowrap px-2 py-1.5">
        <Badge className={PRIORITY_META[task.priority].className}>
          {task.priority}
        </Badge>
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 text-[13px] text-muted">
        {task.category}
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 metric text-[13px] text-muted">
        {task.plannedDate ? formatDayKey(task.plannedDate, "d MMM") : "—"}
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 metric text-[13px] text-muted">
        {task.dueDate ? formatDayKey(task.dueDate, "d MMM") : "—"}
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 text-right metric text-[13px] text-muted">
        {formatDuration(task.actualMinutes ?? task.estimateMinutes)}
      </td>
      <td className="w-10 px-1 py-1.5 text-right">
        <TaskActionsMenu task={task} onEdit={() => setEditing(true)} />
        <TaskDialog open={editing} onOpenChange={setEditing} task={task} />
      </td>
    </tr>
  );
}

export function TaskTable({ tasks }: { tasks: TaskDTO[] }) {
  return (
    <div className="overflow-x-auto overscroll-x-contain">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">
          All tasks matching the current filters
        </caption>
        <thead>
          <tr className="border-b border-line bg-panel-alt">
            <th scope="col" className="w-8 px-2 py-2">
              <span className="sr-only">Complete</span>
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Task
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Status
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Priority
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Category
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Planned
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-left">
              Due
            </th>
            <th scope="col" className="mono-label px-2 py-2 text-right">
              Effort
            </th>
            <th scope="col" className="w-10 px-1 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <TableRow key={task.id} task={task} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

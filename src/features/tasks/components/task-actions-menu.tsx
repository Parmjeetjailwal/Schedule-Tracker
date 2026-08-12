"use client";

import * as React from "react";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Ellipsis,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Dot } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUS_META, TASK_STATUSES, type TaskStatus } from "@/lib/constants";
import type { ActionResult } from "@/lib/dto";
import type { TaskDTO } from "@/lib/dto";
import {
  archiveTask,
  deleteTask,
  duplicateTask,
  restoreTask,
  setTaskStatus,
} from "../actions";
import { TaskDialog } from "./task-dialog";

/** Shared row-level actions for both the board and table views. */
export function TaskActionsMenu({
  task,
  onStatusChange,
  onEdit,
}: {
  task: TaskDTO;
  onStatusChange?: (status: TaskStatus) => void;
  onEdit?: () => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [, startTransition] = React.useTransition();

  function run(
    action: () => Promise<ActionResult<unknown>>,
    undo?: { label: string; run: () => Promise<unknown> },
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Done", {
        action: undo
          ? {
              label: undo.label,
              onClick: () => {
                void undo.run();
              },
            }
          : undefined,
      });
    });
  }

  function changeStatus(status: TaskStatus) {
    if (onStatusChange) {
      onStatusChange(status);
      return;
    }
    run(() => setTaskStatus({ id: task.id, status }));
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${task.title}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => (onEdit ? onEdit() : setEditing(true))}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => run(() => duplicateTask(task.id))}>
            <Copy />
            Duplicate
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuLabel>Set status</DropdownMenuLabel>
          {TASK_STATUSES.map((value) => (
            <DropdownMenuItem
              key={value}
              disabled={value === task.status}
              onSelect={() => changeStatus(value)}
            >
              <Dot className={STATUS_META[value].dot} />
              {STATUS_META[value].label}
            </DropdownMenuItem>
          ))}

          <DropdownMenuSeparator />
          {task.archivedAt ? (
            <DropdownMenuItem onSelect={() => run(() => restoreTask(task.id))}>
              <ArchiveRestore />
              Restore
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onSelect={() =>
                run(() => archiveTask(task.id), {
                  label: "Undo",
                  run: () => restoreTask(task.id),
                })
              }
            >
              <Archive />
              Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            destructive
            onSelect={() => setConfirmingDelete(true)}
          >
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {onEdit ? null : (
        <TaskDialog open={editing} onOpenChange={setEditing} task={task} />
      )}

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this task?"
        description={`"${task.title}" and its steps will be removed permanently. Archive it instead if you may need it later.`}
        confirmLabel="Delete task"
        onConfirm={() => run(() => deleteTask(task.id))}
      />
    </>
  );
}

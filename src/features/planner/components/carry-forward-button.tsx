"use client";

import * as React from "react";
import { ChevronsRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { relativeDayLabel, type DayKey } from "@/lib/date";
import { carryForwardTasks } from "@/features/tasks/actions";

/**
 * Explicit bulk move of unfinished work. Confirmation is required so tasks are
 * never relocated without the user asking for it.
 */
export function CarryForwardButton({
  from,
  to,
  count,
  label = "Carry open tasks forward",
}: {
  from: DayKey;
  to: DayKey;
  count: number;
  label?: string;
}) {
  const [confirming, setConfirming] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={pending || count === 0}
        onClick={() => setConfirming(true)}
      >
        {pending ? <Loader2 className="animate-spin" /> : <ChevronsRight />}
        {label}
        <span className="metric text-[13px] text-muted">
          {count}
        </span>
      </Button>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive={false}
        title="Move unfinished work?"
        description={`${count} open task${count === 1 ? "" : "s"} from ${relativeDayLabel(from).toLowerCase()} will move to ${relativeDayLabel(to).toLowerCase()}. Completed tasks stay where they are.`}
        confirmLabel="Move tasks"
        onConfirm={() =>
          startTransition(async () => {
            const result = await carryForwardTasks({ from, to });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success(result.message ?? "Tasks moved");
          })
        }
      />
    </>
  );
}

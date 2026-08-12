"use client";

import * as React from "react";
import { ChevronsRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { relativeDayLabel, type DayKey } from "@/lib/date";
import { carryOverdueForward } from "@/features/tasks/actions";

/** Moves every unfinished task from earlier days onto the selected day. */
export function MoveOverdueButton({
  to,
  count,
}: {
  to: DayKey;
  count: number;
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
        Move all to this day
        <span className="metric text-[13px] text-muted">
          {count}
        </span>
      </Button>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive={false}
        title="Move all unfinished work?"
        description={`${count} open task${count === 1 ? "" : "s"} left on earlier days will move to ${relativeDayLabel(to).toLowerCase()}. Completed tasks stay where they are.`}
        confirmLabel="Move tasks"
        onConfirm={() =>
          startTransition(async () => {
            const result = await carryOverdueForward({ to });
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

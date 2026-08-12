"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskDialog } from "./task-dialog";

export function NewTaskButton({
  defaultDate,
  label = "New task",
}: {
  defaultDate?: string;
  label?: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus />
        {label}
      </Button>
      <TaskDialog
        open={open}
        onOpenChange={setOpen}
        defaultDate={defaultDate}
      />
    </>
  );
}

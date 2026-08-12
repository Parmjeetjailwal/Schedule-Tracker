"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { DayKey } from "@/lib/date";
import type { TaskDTO, TimeBlockDTO } from "@/lib/dto";
import { Timeline } from "./timeline";
import { TimeBlockDialog } from "./time-block-dialog";

/** Timeline with editing affordances, used on the Planner. */
export function TimelinePanel({
  date,
  blocks,
  tasks,
  workdayStart,
  workdayEnd,
}: {
  date: DayKey;
  blocks: TimeBlockDTO[];
  tasks: TaskDTO[];
  workdayStart: number;
  workdayEnd: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState<TimeBlockDTO | null>(null);

  function openNew() {
    setActive(null);
    setOpen(true);
  }

  function openExisting(block: TimeBlockDTO) {
    setActive(block);
    setOpen(true);
  }

  return (
    <Panel>
      <PanelHeader
        title="Time blocks"
        meta={`${blocks.length} scheduled`}
        actions={
          <Button variant="outline" size="sm" onClick={openNew}>
            <Plus />
            Add block
          </Button>
        }
      />
      <Timeline
        date={date}
        blocks={blocks}
        workdayStart={workdayStart}
        workdayEnd={workdayEnd}
        onEditBlock={openExisting}
        onAddBlock={openNew}
      />
      <TimeBlockDialog
        open={open}
        onOpenChange={setOpen}
        date={date}
        block={active}
        tasks={tasks}
      />
    </Panel>
  );
}

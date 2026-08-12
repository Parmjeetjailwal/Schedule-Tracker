"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Badge, Dot } from "@/components/ui/badge";
import {
  PRIORITY_META,
  STATUS_META,
  TASK_STATUSES,
  type TaskStatus,
} from "@/lib/constants";
import { formatDayKey, formatDuration } from "@/lib/date";
import type { TaskDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";
import { setTaskStatus } from "../actions";
import { TaskActionsMenu } from "./task-actions-menu";

const COLUMN_PREFIX = "status:";

function TaskCard({
  task,
  dragging = false,
}: {
  task: TaskDTO;
  dragging?: boolean;
}) {
  const priority = PRIORITY_META[task.priority];

  return (
    <div
      className={cn(
        "rounded-[8px] border border-line bg-panel p-2",
        dragging && "border-accent shadow-lg",
      )}
    >
      <div className="flex items-start gap-1.5">
        <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-ink">
          {task.title}
        </p>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <Badge className={priority.className}>{task.priority}</Badge>
        <span className="text-[13px] text-muted">
          {task.category}
        </span>
        <span className="metric text-[13px] text-muted">
          {formatDuration(task.estimateMinutes)}
        </span>
        {task.plannedDate ? (
          <span className="metric text-[13px] text-muted">
            {formatDayKey(task.plannedDate, "d MMM")}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function DraggableCard({ task }: { task: TaskDTO }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
  });

  return (
    <div ref={setNodeRef} className={cn("relative", isDragging && "opacity-40")}>
      <div className="absolute right-1 top-1 z-10 flex items-center gap-0.5">
        <button
          type="button"
          aria-label={`Move ${task.title}`}
          className="cursor-grab touch-none rounded-[6px] p-0.5 text-muted transition-colors hover:bg-panel-alt hover:text-ink active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </button>
        <TaskActionsMenu task={task} />
      </div>
      <div className="pr-14">
        <TaskCard task={task} />
      </div>
    </div>
  );
}

function Column({
  status,
  tasks,
}: {
  status: TaskStatus;
  tasks: TaskDTO[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `${COLUMN_PREFIX}${status}` });
  const meta = STATUS_META[status];

  return (
    <section
      aria-label={meta.label}
      className="flex w-[272px] shrink-0 flex-col rounded-[8px] border border-line bg-panel-alt"
    >
      <header className="flex items-center justify-between gap-2 border-b border-line px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Dot className={meta.dot} />
          <h3 className="truncate text-[12px] font-semibold uppercase tracking-[0.06em] text-ink">
            {meta.label}
          </h3>
        </div>
        <span className="metric text-[13px] text-muted">
          {tasks.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-40 flex-1 flex-col gap-1.5 p-1.5 transition-colors",
          isOver && "bg-accent-soft",
        )}
      >
        {tasks.length === 0 ? (
          <p className="rounded-[8px] border border-dashed border-line px-2 py-4 text-center text-[11px] text-muted">
            Drop tasks here
          </p>
        ) : (
          tasks.map((task) => <DraggableCard key={task.id} task={task} />)
        )}
      </div>
    </section>
  );
}

export function TaskBoard({ tasks }: { tasks: TaskDTO[] }) {
  const router = useRouter();
  const [items, setItems] = React.useState(tasks);
  const [activeTask, setActiveTask] = React.useState<TaskDTO | null>(null);

  const signature = tasks.map((task) => `${task.id}:${task.status}`).join(",");
  React.useEffect(() => {
    setItems(tasks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function onDragStart(event: DragStartEvent) {
    setActiveTask(items.find((task) => task.id === event.active.id) ?? null);
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const overId = String(over.id);
    if (!overId.startsWith(COLUMN_PREFIX)) return;

    const status = overId.slice(COLUMN_PREFIX.length) as TaskStatus;
    const taskId = String(active.id);
    const task = items.find((item) => item.id === taskId);
    if (!task || task.status === status) return;

    const previous = items;
    setItems((current) =>
      current.map((item) =>
        item.id === taskId ? { ...item, status } : item,
      ),
    );

    const result = await setTaskStatus({ id: taskId, status });
    if (!result.ok) {
      setItems(previous);
      toast.error(result.error);
      return;
    }
    toast.success(`Moved to ${STATUS_META[status].label}`);
    router.refresh();
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      modifiers={[restrictToWindowEdges]}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="flex gap-2 overflow-x-auto overscroll-x-contain p-3">
        {TASK_STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={items.filter((task) => task.status === status)}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-[248px]">
            <TaskCard task={activeTask} dragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

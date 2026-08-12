"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GripVertical, Inbox, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, Meter, Panel, PanelHeader } from "@/components/ui/panel";
import { TaskRow } from "@/features/tasks/components/task-row";
import { TaskDialog } from "@/features/tasks/components/task-dialog";
import { reorderTasks, scheduleTask } from "@/features/tasks/actions";
import {
  formatDayKey,
  formatDuration,
  isWeekendKey,
  todayKey,
  type DayKey,
} from "@/lib/date";
import type { TaskDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";

export interface DayStat {
  date: DayKey;
  total: number;
  done: number;
  completionRate: number;
  plannedMinutes: number;
}

const DAY_PREFIX = "day:";
const DAY_LIST = "list:day";
const BACKLOG_LIST = "list:backlog";

function SortableTask({ task }: { task: TaskDTO }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && "opacity-40")}
    >
      <TaskRow
        task={task}
        handle={
          <button
            type="button"
            aria-label={`Reorder ${task.title}`}
            className="mt-0.5 shrink-0 cursor-grab touch-none rounded-[6px] p-0.5 text-muted transition-colors hover:bg-panel hover:text-ink active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-3.5" />
          </button>
        }
      />
    </div>
  );
}

function WeekDayCell({
  stat,
  selected,
  onSelect,
}: {
  stat: DayStat;
  selected: boolean;
  onSelect: (date: DayKey) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `${DAY_PREFIX}${stat.date}` });
  const isToday = stat.date === todayKey();

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onSelect(stat.date)}
      aria-pressed={selected}
      aria-label={`${formatDayKey(stat.date, "EEEE d MMMM")}, ${stat.total} tasks`}
      className={cn(
        "flex h-[92px] flex-col justify-between rounded-[8px] border p-2 text-left transition-colors",
        selected
          ? "border-accent bg-accent-soft"
          : "border-line bg-panel hover:border-line-strong",
        isOver && "border-orange bg-orange-soft",
        isWeekendKey(stat.date) && !selected && "bg-panel-alt",
      )}
    >
      <div className="flex items-baseline justify-between gap-1">
        <span
          className={cn(
            "text-[13px]",
            selected ? "text-accent" : "text-muted",
          )}
        >
          {formatDayKey(stat.date, "EEE")}
        </span>
        <span
          className={cn(
            "metric text-[15px]",
            isToday ? "font-semibold text-orange" : "text-ink",
          )}
        >
          {formatDayKey(stat.date, "dd")}
        </span>
      </div>

      <div>
        <Meter
          value={stat.completionRate}
          label={`Completion for ${stat.date}`}
          barClassName="bg-green"
        />
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="metric text-[13px] text-muted">
            {stat.done}/{stat.total}
          </span>
          <span className="truncate metric text-[13px] text-muted">
            {formatDuration(stat.plannedMinutes)}
          </span>
        </div>
      </div>
    </button>
  );
}

function DropList({
  id,
  children,
  isEmpty,
  empty,
}: {
  id: string;
  children: React.ReactNode;
  isEmpty: boolean;
  empty: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-h-32 transition-colors",
        isOver && "bg-accent-soft/60",
      )}
    >
      {isEmpty ? empty : children}
    </div>
  );
}

export function PlannerBoard({
  date,
  stats,
  dayTasks,
  backlogTasks,
  timelineSlot,
}: {
  date: DayKey;
  stats: DayStat[];
  dayTasks: TaskDTO[];
  backlogTasks: TaskDTO[];
  timelineSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const [dayItems, setDayItems] = React.useState(dayTasks);
  const [backlogItems, setBacklogItems] = React.useState(backlogTasks);
  const [activeTask, setActiveTask] = React.useState<TaskDTO | null>(null);
  const [creating, setCreating] = React.useState(false);

  const signature = `${dayTasks.map((t) => t.id).join(",")}|${backlogTasks
    .map((t) => t.id)
    .join(",")}`;

  React.useEffect(() => {
    setDayItems(dayTasks);
    setBacklogItems(backlogTasks);
    // Re-sync whenever the server sends a different set of tasks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function findTask(id: string): TaskDTO | undefined {
    return (
      dayItems.find((task) => task.id === id) ??
      backlogItems.find((task) => task.id === id)
    );
  }

  function onDragStart(event: DragStartEvent) {
    setActiveTask(findTask(String(event.active.id)) ?? null);
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const taskId = String(active.id);
    const overId = String(over.id);
    const task = findTask(taskId);
    if (!task) return;

    const previousDay = dayItems;
    const previousBacklog = backlogItems;

    async function apply(run: () => Promise<{ ok: boolean; error?: string }>) {
      const result = await run();
      if (!result.ok) {
        // Restore the pre-drag order and say why the move failed.
        setDayItems(previousDay);
        setBacklogItems(previousBacklog);
        toast.error(result.error ?? "Could not move that task");
        return;
      }
      router.refresh();
    }

    // Dropped onto a day in the week strip.
    if (overId.startsWith(DAY_PREFIX)) {
      const target = overId.slice(DAY_PREFIX.length);
      if (task.plannedDate === target) return;

      setDayItems((items) =>
        target === date
          ? [...items, task]
          : items.filter((item) => item.id !== taskId),
      );
      setBacklogItems((items) => items.filter((item) => item.id !== taskId));

      await apply(() => scheduleTask({ id: taskId, plannedDate: target }));
      toast.success(`Moved to ${formatDayKey(target, "EEE d MMM")}`);
      return;
    }

    const overInBacklog =
      overId === BACKLOG_LIST || backlogItems.some((item) => item.id === overId);
    const overInDay =
      overId === DAY_LIST || dayItems.some((item) => item.id === overId);

    const fromBacklog = backlogItems.some((item) => item.id === taskId);

    // Backlog -> selected day.
    if (overInDay && fromBacklog) {
      setBacklogItems((items) => items.filter((item) => item.id !== taskId));
      setDayItems((items) => [...items, task]);
      await apply(() => scheduleTask({ id: taskId, plannedDate: date }));
      toast.success("Scheduled for this day");
      return;
    }

    // Selected day -> backlog.
    if (overInBacklog && !fromBacklog) {
      setDayItems((items) => items.filter((item) => item.id !== taskId));
      setBacklogItems((items) => [...items, task]);
      await apply(() => scheduleTask({ id: taskId, plannedDate: null }));
      toast.success("Moved to the backlog");
      return;
    }

    // Reorder within the selected day.
    if (overInDay && !fromBacklog && taskId !== overId) {
      const oldIndex = dayItems.findIndex((item) => item.id === taskId);
      const newIndex = dayItems.findIndex((item) => item.id === overId);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(dayItems, oldIndex, newIndex);
      setDayItems(reordered);
      await apply(() => reorderTasks(reordered.map((item) => item.id)));
    }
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
      <div className="flex flex-col gap-3">
        <Panel>
          <PanelHeader
            title="Week strip"
            meta="Drag a task onto a day to move it"
          />
          <div className="grid grid-cols-4 gap-2 p-3 sm:grid-cols-7">
            {stats.map((stat) => (
              <WeekDayCell
                key={stat.date}
                stat={stat}
                selected={stat.date === date}
                onSelect={(next) => router.push(`/planner?date=${next}`)}
              />
            ))}
          </div>
        </Panel>

        <div className="grid gap-3 xl:grid-cols-12">
          <Panel className="xl:col-span-5">
            <PanelHeader
              title="Day plan"
              meta={`${dayItems.length} tasks`}
              actions={
                <Button variant="outline" size="sm" onClick={() => setCreating(true)}>
                  <Plus />
                  New task
                </Button>
              }
            />
            <SortableContext
              items={dayItems.map((task) => task.id)}
              strategy={verticalListSortingStrategy}
            >
              <DropList
                id={DAY_LIST}
                isEmpty={dayItems.length === 0}
                empty={
                  <EmptyState
                    icon={CalendarDays}
                    title="Nothing planned for this day"
                    description="Drag work in from the backlog, or create a task."
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCreating(true)}
                      >
                        <Plus />
                        New task
                      </Button>
                    }
                  />
                }
              >
                {dayItems.map((task) => (
                  <SortableTask key={task.id} task={task} />
                ))}
              </DropList>
            </SortableContext>
          </Panel>

          <Panel className="xl:col-span-4">
            <PanelHeader
              title="Backlog"
              meta={`${backlogItems.length} unscheduled`}
            />
            <SortableContext
              items={backlogItems.map((task) => task.id)}
              strategy={verticalListSortingStrategy}
            >
              <DropList
                id={BACKLOG_LIST}
                isEmpty={backlogItems.length === 0}
                empty={
                  <EmptyState
                    icon={Inbox}
                    title="Backlog is clear"
                    description="Unscheduled tasks collect here until you plan them."
                  />
                }
              >
                {backlogItems.map((task) => (
                  <SortableTask key={task.id} task={task} />
                ))}
              </DropList>
            </SortableContext>
          </Panel>

          <div className="xl:col-span-3">{timelineSlot}</div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-64 max-w-[80vw] rounded-[8px] border border-accent bg-panel px-2.5 py-2 shadow-lg">
            <p className="truncate text-[13px] font-medium text-ink">
              {activeTask.title}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              {activeTask.category} · {formatDuration(activeTask.estimateMinutes)}
            </p>
          </div>
        ) : null}
      </DragOverlay>

      <TaskDialog
        open={creating}
        onOpenChange={setCreating}
        defaultDate={date}
      />
    </DndContext>
  );
}

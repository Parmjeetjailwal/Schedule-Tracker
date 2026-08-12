import { Inbox } from "lucide-react";
import { EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { StatTile } from "@/components/ui/stat-tile";
import { NewTaskButton } from "@/features/tasks/components/new-task-button";
import { TaskBoard } from "@/features/tasks/components/task-board";
import { TaskFilters } from "@/features/tasks/components/task-filters";
import { TaskTable } from "@/features/tasks/components/task-table";
import {
  countArchivedTasks,
  getCategories,
  listTasks,
} from "@/features/tasks/queries";
import { taskFilterSchema } from "@/lib/validation";
import { formatDuration } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Unknown or malformed query values fall back to the defaults.
  const parsed = taskFilterSchema.safeParse(params);
  const filters = parsed.success
    ? parsed.data
    : taskFilterSchema.parse({});

  const [tasks, categories, archivedCount] = await Promise.all([
    listTasks(filters),
    getCategories(),
    countArchivedTasks(),
  ]);

  const openCount = tasks.filter((task) => task.status !== "DONE").length;
  const blockedCount = tasks.filter((task) => task.status === "BLOCKED").length;
  const effort = tasks.reduce((sum, task) => sum + task.estimateMinutes, 0);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="mono-label">Task register</p>
          <h1 className="truncate text-[17px] font-semibold leading-tight text-ink sm:text-lg">
            {filters.archived ? "Archived tasks" : "All tasks"}
          </h1>
        </div>
        <NewTaskButton />
      </div>

      <Panel>
        <PanelHeader
          title="Register summary"
          meta={`${tasks.length} matching`}
        />
        <div className="grid grid-cols-2 gap-4 p-3 sm:grid-cols-4">
          <StatTile label="Matching" value={String(tasks.length)} />
          <StatTile label="Open" value={String(openCount)} tone="accent" />
          <StatTile
            label="Blocked"
            value={String(blockedCount)}
            tone={blockedCount ? "red" : "default"}
          />
          <StatTile label="Estimated effort" value={formatDuration(effort)} />
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Filters" />
        <TaskFilters categories={categories} archivedCount={archivedCount} />
      </Panel>

      <Panel>
        <PanelHeader
          title={filters.view === "table" ? "Table view" : "Board view"}
          meta={
            filters.view === "table"
              ? "Sortable register"
              : "Drag cards to change status"
          }
        />
        {tasks.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No tasks match these filters"
            description={
              filters.archived
                ? "Archived tasks appear here once you archive them."
                : "Adjust the filters, or create a task to get started."
            }
            action={filters.archived ? undefined : <NewTaskButton />}
          />
        ) : filters.view === "table" ? (
          <TaskTable tasks={tasks} />
        ) : (
          <TaskBoard tasks={tasks} />
        )}
      </Panel>
    </div>
  );
}

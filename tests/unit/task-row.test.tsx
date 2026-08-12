import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TaskRow } from "@/features/tasks/components/task-row";
import type { TaskDTO } from "@/lib/dto";

const setTaskStatus = vi.fn().mockResolvedValue({ ok: true, message: "Status updated" });
const toggleSubtask = vi.fn().mockResolvedValue({ ok: true });

vi.mock("@/features/tasks/actions", () => ({
  setTaskStatus: (...args: unknown[]) => setTaskStatus(...args),
  toggleSubtask: (...args: unknown[]) => toggleSubtask(...args),
  archiveTask: vi.fn(),
  restoreTask: vi.fn(),
  deleteTask: vi.fn(),
  duplicateTask: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: "task-1",
    title: "Rotate expiring TLS certificates",
    description: null,
    status: "PLANNED",
    priority: "P1",
    category: "Maintenance",
    plannedDate: "2026-08-12",
    dueDate: null,
    estimateMinutes: 60,
    actualMinutes: null,
    blockedReason: null,
    recurrenceRule: null,
    completedAt: null,
    archivedAt: null,
    carriedCount: 0,
    sortOrder: 0,
    tags: [],
    subtasks: [],
    ...overrides,
  };
}

describe("TaskRow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the title, priority, status, and effort", () => {
    render(<TaskRow task={makeTask()} />);

    expect(screen.getByText("Rotate expiring TLS certificates")).toBeInTheDocument();
    expect(screen.getByText("P1")).toBeInTheDocument();
    expect(screen.getByText("Planned")).toBeInTheDocument();
    expect(screen.getByText("1h")).toBeInTheDocument();
    expect(screen.getByText("Maintenance")).toBeInTheDocument();
  });

  it("completes a task when the checkbox is ticked", async () => {
    const user = userEvent.setup();
    render(<TaskRow task={makeTask()} />);

    await user.click(
      screen.getByRole("checkbox", {
        name: /complete rotate expiring tls certificates/i,
      }),
    );

    expect(setTaskStatus).toHaveBeenCalledWith({
      id: "task-1",
      status: "DONE",
    });
  });

  it("reopens a completed task", async () => {
    const user = userEvent.setup();
    render(<TaskRow task={makeTask({ status: "DONE" })} />);

    await user.click(
      screen.getByRole("checkbox", {
        name: /reopen rotate expiring tls certificates/i,
      }),
    );

    expect(setTaskStatus).toHaveBeenCalledWith({
      id: "task-1",
      status: "PLANNED",
    });
  });

  it("surfaces the blocked reason", () => {
    render(
      <TaskRow
        task={makeTask({
          status: "BLOCKED",
          blockedReason: "Waiting on the network team",
        })}
      />,
    );

    expect(screen.getByText("Waiting on the network team")).toBeInTheDocument();
    expect(screen.getByText("Blocked")).toBeInTheDocument();
  });

  it("flags work that has been carried forward", () => {
    render(<TaskRow task={makeTask({ carriedCount: 2 })} />);
    expect(screen.getByText(/carried ×2/i)).toBeInTheDocument();
  });

  it("expands subtasks on request", async () => {
    const user = userEvent.setup();
    render(
      <TaskRow
        task={makeTask({
          subtasks: [
            { id: "s1", title: "Snapshot current state", done: true },
            { id: "s2", title: "Verify health checks", done: false },
          ],
        })}
      />,
    );

    expect(screen.queryByText("Verify health checks")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /steps 1\/2/i }));
    expect(screen.getByText("Verify health checks")).toBeInTheDocument();
  });
});

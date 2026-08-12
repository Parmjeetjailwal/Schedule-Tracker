import { MobileNav, Sidebar } from "@/components/shell/navigation";
import { ResizableSidebar } from "@/components/shell/resizable-sidebar";
import { Topbar } from "@/components/shell/topbar";
import { getTasksForDay } from "@/features/tasks/queries";
import { getPreferences } from "@/features/settings/queries";
import { toMetricTask } from "@/features/tasks/mappers";
import { computeDayMetrics } from "@/lib/metrics";
import { formatDayKey, todayKey } from "@/lib/date";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const today = todayKey();
  const [preferences, tasks] = await Promise.all([
    getPreferences(),
    getTasksForDay(today),
  ]);

  const metrics = computeDayMetrics(tasks.map(toMetricTask), today);
  const pulse = {
    label: formatDayKey(today, "dd MMM"),
    total: metrics.total,
    done: metrics.done,
    blocked: metrics.blocked,
    completionRate: metrics.completionRate,
  };

  return (
    <div className="relative flex min-h-dvh">
      <ResizableSidebar>
        <Sidebar pulse={pulse} theme={preferences.theme} />
      </ResizableSidebar>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar theme={preferences.theme} />
        <main
          id="main"
          className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-8"
        >
          {children}
        </main>
      </div>

      <MobileNav />
    </div>
  );
}

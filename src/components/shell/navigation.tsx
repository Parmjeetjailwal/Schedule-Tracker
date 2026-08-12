"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity } from "lucide-react";
import { Meter } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, PRIMARY_NAV, type NavItem } from "./nav-items";
import { ThemeToggle } from "./theme-toggle";

export interface DayPulse {
  label: string;
  total: number;
  done: number;
  blocked: number;
  completionRate: number;
}

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={item.hint}
      className={cn(
        "group flex items-center gap-3 rounded-[8px] px-2.5 py-2 transition-colors",
        active
          ? "bg-accent-soft font-medium text-accent"
          : "text-muted hover:bg-panel-alt hover:text-ink",
      )}
    >
      <item.icon className="size-[18px] shrink-0" />
      <span className="min-w-0 flex-1 truncate text-[14px]">{item.label}</span>
      {item.placeholder ? (
        <span
          title="Static placeholder route"
          className="shrink-0 rounded-full bg-panel-alt px-2 py-0.5 text-[11px] font-medium text-muted"
        >
          Soon
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar({
  pulse,
  theme,
}: {
  pulse: DayPulse;
  theme: "light" | "dark";
}) {
  const isActive = useIsActive();

  return (
    <nav
      aria-label="Primary"
      className="sticky top-0 flex h-dvh w-full flex-col border-r border-line bg-panel"
    >
      <div className="flex h-16 shrink-0 items-center gap-3 px-4">
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-[8px] bg-accent text-[13px] font-semibold text-accent-ink"
        >
          O
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold text-ink">OpsDay</p>
          <p className="truncate text-[12px] text-muted">CloudOps desk</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-2 pb-1.5 text-[12px] font-medium text-muted">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink item={item} active={isActive(item.href)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-3 mb-3 shrink-0 rounded-[10px] bg-panel-alt p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-ink">Today</span>
          <span className="metric text-[13px] text-muted">
            {pulse.done}/{pulse.total}
          </span>
        </div>
        <Meter
          value={pulse.completionRate}
          label="Today's completion"
          barClassName="bg-green"
          className="mt-2.5 bg-line"
        />
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
          <Activity className="size-3.5 shrink-0" aria-hidden="true" />
          {pulse.total === 0
            ? "Nothing scheduled"
            : pulse.blocked > 0
              ? `${pulse.blocked} blocked`
              : `${pulse.completionRate}% complete`}
        </p>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <ThemeToggle theme={theme} />
      </div>
    </nav>
  );
}

export function MobileNav() {
  const isActive = useIsActive();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5">
        {PRIMARY_NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 border-t-2 px-1 transition-colors",
                  active
                    ? "border-accent text-accent"
                    : "border-transparent text-muted",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="max-w-full truncate text-[10px] font-medium">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

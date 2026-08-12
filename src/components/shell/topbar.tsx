"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NAV_ITEMS } from "./nav-items";
import { QuickAddTask } from "./quick-add-task";
import { ThemeToggle } from "./theme-toggle";
import { formatDayKey, todayKey } from "@/lib/date";

/** Renders the wall-clock time only after mount to avoid a hydration mismatch. */
function Clock() {
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span
      className="metric w-[3.5rem] text-right text-[14px] text-muted"
      suppressHydrationWarning
    >
      {now
        ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
        : "--:--"}
    </span>
  );
}

export function Topbar({ theme }: { theme: "light" | "dark" }) {
  const pathname = usePathname();
  const current = NAV_ITEMS.find((item) => pathname.startsWith(item.href));

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-accent text-[13px] font-semibold text-accent-ink"
        >
          O
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-semibold text-ink">
          {current?.label ?? "OpsDay"}
        </p>
        <p className="truncate text-[13px] text-muted">
          {formatDayKey(todayKey(), "EEEE d MMMM")}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Clock />
        <QuickAddTask />

        <div className="lg:hidden">
          <ThemeToggle theme={theme} variant="icon" />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild className="lg:hidden">
            <Button variant="outline" size="icon" aria-label="Open navigation menu">
              <Menu />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>All sections</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {NAV_ITEMS.map((item) => (
              <DropdownMenuItem key={item.href} asChild>
                <Link href={item.href}>
                  <item.icon />
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="text-[13px] text-muted">
                    {item.code}
                  </span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

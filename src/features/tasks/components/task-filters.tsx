"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Columns3, LayoutList, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import {
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const ANY = "any";

const SORT_OPTIONS = [
  { value: "priority", label: "Priority" },
  { value: "due", label: "Due date" },
  { value: "title", label: "Title" },
  { value: "status", label: "Status" },
  { value: "created", label: "Manual order" },
];

export function TaskFilters({
  categories,
  archivedCount,
}: {
  categories: string[];
  archivedCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const view = searchParams.get("view") ?? "board";
  const archived = searchParams.get("archived") === "true";
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");

  const setParam = React.useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === null || value === "" || value === ANY) params.delete(key);
      else params.set(key, value);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Debounce search so typing does not fire a request per keystroke.
  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (query === current) return;
    const timer = window.setTimeout(() => setParam("q", query || null), 300);
    return () => window.clearTimeout(timer);
  }, [query, searchParams, setParam]);

  const hasFilters =
    Boolean(searchParams.get("q")) ||
    Boolean(searchParams.get("status")) ||
    Boolean(searchParams.get("priority")) ||
    Boolean(searchParams.get("category"));

  return (
    <div className="flex flex-wrap items-center gap-2 p-3">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
        />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tasks"
          aria-label="Search tasks"
          className="h-8 pl-8"
        />
      </div>

      <Select
        value={searchParams.get("status") ?? ANY}
        onValueChange={(value) => setParam("status", value)}
      >
        <SelectTrigger aria-label="Filter by status" className="h-8 w-[8.5rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>All statuses</SelectItem>
          {TASK_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {STATUS_META[status].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("priority") ?? ANY}
        onValueChange={(value) => setParam("priority", value)}
      >
        <SelectTrigger aria-label="Filter by priority" className="h-8 w-[8.5rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>All priorities</SelectItem>
          {TASK_PRIORITIES.map((priority) => (
            <SelectItem key={priority} value={priority}>
              {PRIORITY_META[priority].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("category") ?? ANY}
        onValueChange={(value) => setParam("category", value)}
      >
        <SelectTrigger aria-label="Filter by category" className="h-8 w-[9rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>All categories</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category} value={category}>
              {category}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("sort") ?? "priority"}
        onValueChange={(value) => setParam("sort", value)}
      >
        <SelectTrigger aria-label="Sort tasks" className="h-8 w-[8.5rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              Sort: {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQuery("");
            router.replace(`${pathname}?view=${view}`, { scroll: false });
          }}
        >
          <X />
          Clear
        </Button>
      ) : null}

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant={archived ? "subtle" : "ghost"}
          size="sm"
          aria-pressed={archived}
          onClick={() => setParam("archived", archived ? null : "true")}
        >
          Archived
          <span className="metric text-[13px] text-muted">
            {archivedCount}
          </span>
        </Button>

        <div
          role="group"
          aria-label="View mode"
          className="flex items-center rounded-[8px] border border-line p-0.5"
        >
          <Tooltip label="Board view">
            <button
              type="button"
              aria-label="Board view"
              aria-pressed={view === "board"}
              onClick={() => setParam("view", "board")}
              className={cn(
                "flex size-6 items-center justify-center rounded-[6px] transition-colors",
                view === "board"
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:text-ink",
              )}
            >
              <Columns3 className="size-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Table view">
            <button
              type="button"
              aria-label="Table view"
              aria-pressed={view === "table"}
              onClick={() => setParam("view", "table")}
              className={cn(
                "flex size-6 items-center justify-center rounded-[6px] transition-colors",
                view === "table"
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:text-ink",
              )}
            >
              <LayoutList className="size-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

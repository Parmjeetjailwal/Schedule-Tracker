"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { setTheme } from "@/features/settings/actions";

type Theme = "light" | "dark";

/**
 * Applies the theme class immediately for instant feedback, then persists it.
 * A failed save reverts the class so the UI never disagrees with storage.
 */
export function ThemeToggle({
  theme,
  variant = "full",
}: {
  theme: Theme;
  variant?: "full" | "icon";
}) {
  const [current, setCurrent] = React.useState<Theme>(theme);
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => setCurrent(theme), [theme]);

  function apply(next: Theme) {
    document.documentElement.classList.toggle("dark", next === "dark");
    setCurrent(next);
  }

  function toggle() {
    const previous = current;
    const next: Theme = current === "dark" ? "light" : "dark";
    apply(next);

    startTransition(async () => {
      const result = await setTheme(next);
      if (!result.ok) {
        apply(previous);
        toast.error(result.error);
      }
    });
  }

  const isDark = current === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  if (variant === "icon") {
    return (
      <Tooltip label={label}>
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-label={label}
          aria-pressed={isDark}
          className="flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-line bg-panel text-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-60"
        >
          {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </button>
      </Tooltip>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={label}
      aria-pressed={isDark}
      className="flex w-full items-center gap-2 rounded-[8px] border border-line bg-panel px-2 py-1.5 text-left transition-colors hover:border-line-strong disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-[6px]",
          isDark ? "bg-ink text-canvas" : "bg-panel-alt text-muted",
        )}
      >
        {isDark ? <Moon className="size-3" /> : <Sun className="size-3" />}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
        {isDark ? "Dark" : "Light"}
      </span>
      {/* Fixed-width track keeps the control from resizing between states. */}
      <span
        aria-hidden="true"
        className={cn(
          "flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors",
          isDark ? "border-accent bg-accent" : "border-line-strong bg-panel-alt",
        )}
      >
        <span
          className={cn(
            "size-2.5 rounded-full transition-transform",
            isDark
              ? "translate-x-3.5 bg-canvas"
              : "translate-x-0.5 bg-line-strong",
          )}
        />
      </span>
    </button>
  );
}

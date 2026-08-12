"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const MIN_RATIO = 0.25;
const MAX_RATIO = 0.75;

function clamp(value: number) {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, value));
}

function readStored(key: string, fallback: number) {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? clamp(parsed) : fallback;
}

/**
 * Two-column layout with a draggable divider. Stacks on small screens, where
 * the divider is hidden and both sides take the full width.
 */
export function SplitView({
  storageKey,
  defaultRatio = 0.6,
  left,
  right,
  className,
  label = "Resize columns",
}: {
  storageKey: string;
  defaultRatio?: number;
  left: React.ReactNode;
  right: React.ReactNode;
  className?: string;
  label?: string;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = React.useState(defaultRatio);
  const [dragging, setDragging] = React.useState(false);

  // Read the saved ratio after mount so server and client markup match.
  React.useEffect(() => {
    setRatio(readStored(`split:${storageKey}`, defaultRatio));
  }, [storageKey, defaultRatio]);

  const persist = React.useCallback(
    (next: number) => {
      window.localStorage.setItem(`split:${storageKey}`, String(next));
    },
    [storageKey],
  );

  const updateFromClientX = React.useCallback((clientX: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width === 0) return;
    setRatio(clamp((clientX - rect.left) / rect.width));
  }, []);

  React.useEffect(() => {
    if (!dragging) return;

    function onMove(event: PointerEvent) {
      event.preventDefault();
      updateFromClientX(event.clientX);
    }
    function onUp() {
      setDragging(false);
    }

    document.body.classList.add("is-resizing");
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    return () => {
      document.body.classList.remove("is-resizing");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, updateFromClientX]);

  React.useEffect(() => {
    if (dragging) return;
    persist(ratio);
  }, [dragging, ratio, persist]);

  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.shiftKey ? 0.1 : 0.02;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setRatio((value) => clamp(value - step));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setRatio((value) => clamp(value + step));
    } else if (event.key === "Home") {
      event.preventDefault();
      setRatio(MIN_RATIO);
    } else if (event.key === "End") {
      event.preventDefault();
      setRatio(MAX_RATIO);
    } else if (event.key === "Enter") {
      event.preventDefault();
      setRatio(defaultRatio);
    }
  }

  return (
    <div
      ref={containerRef}
      className={cn("flex min-w-0 flex-col gap-4 xl:flex-row xl:gap-0", className)}
      style={{ ["--split" as string]: `${ratio * 100}%` }}
    >
      <div className="min-w-0 xl:flex-[0_0_var(--split)] xl:pr-2">{left}</div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={label}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round(MIN_RATIO * 100)}
        aria-valuemax={Math.round(MAX_RATIO * 100)}
        tabIndex={0}
        onPointerDown={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDoubleClick={() => setRatio(defaultRatio)}
        onKeyDown={onKeyDown}
        title="Drag to resize · double-click to reset"
        className={cn(
          "group hidden shrink-0 cursor-col-resize items-center justify-center xl:flex xl:w-4",
          dragging && "xl:flex",
        )}
      >
        <span
          className={cn(
            "h-16 w-1 rounded-full transition-colors",
            dragging
              ? "bg-accent"
              : "bg-line group-hover:bg-line-strong group-focus-visible:bg-accent",
          )}
        />
      </div>

      <div className="min-w-0 xl:flex-1 xl:pl-2">{right}</div>
    </div>
  );
}

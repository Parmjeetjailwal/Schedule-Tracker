"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const MIN_WIDTH = 200;
const MAX_WIDTH = 380;
const DEFAULT_WIDTH = 256;
const STORAGE_KEY = "opsday:sidebar-width";

function clamp(value: number) {
  return Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value)));
}

/**
 * Wraps the sidebar with a draggable right edge. The width is applied only from
 * the `lg` breakpoint up, where the sidebar is visible.
 */
export function ResizableSidebar({ children }: { children: React.ReactNode }) {
  const [width, setWidth] = React.useState(DEFAULT_WIDTH);
  const [dragging, setDragging] = React.useState(false);
  const asideRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed)) setWidth(clamp(parsed));
  }, []);

  React.useEffect(() => {
    if (!dragging) return;

    function onMove(event: PointerEvent) {
      event.preventDefault();
      const left = asideRef.current?.getBoundingClientRect().left ?? 0;
      setWidth(clamp(event.clientX - left));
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
  }, [dragging]);

  React.useEffect(() => {
    if (dragging) return;
    window.localStorage.setItem(STORAGE_KEY, String(width));
  }, [dragging, width]);

  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.shiftKey ? 32 : 8;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setWidth((value) => clamp(value - step));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setWidth((value) => clamp(value + step));
    } else if (event.key === "Enter") {
      event.preventDefault();
      setWidth(DEFAULT_WIDTH);
    }
  }

  return (
    <div
      ref={asideRef}
      className="relative hidden shrink-0 lg:block"
      style={{ width }}
    >
      {children}

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuenow={width}
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MAX_WIDTH}
        tabIndex={0}
        onPointerDown={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDoubleClick={() => setWidth(DEFAULT_WIDTH)}
        onKeyDown={onKeyDown}
        title="Drag to resize · double-click to reset"
        className="group absolute inset-y-0 -right-1 z-30 flex w-2 cursor-col-resize items-center justify-center"
      >
        <span
          className={cn(
            "h-full w-px transition-colors",
            dragging
              ? "bg-accent"
              : "bg-transparent group-hover:bg-line-strong group-focus-visible:bg-accent",
          )}
        />
      </div>
    </div>
  );
}

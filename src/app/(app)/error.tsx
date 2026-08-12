"use client";

import * as React from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[opsday] route error:", error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-xl">
      <Panel>
        <PanelHeader title="Something went wrong" />
        <div className="flex flex-col items-start gap-3 p-4">
          <span className="flex size-9 items-center justify-center rounded-[8px] border border-red/40 bg-red-soft text-red">
            <TriangleAlert className="size-4" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-ink">
              This section could not be loaded.
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Your data is safe. Retry the request, and if it keeps failing check
              that the database is migrated and seeded.
            </p>
            {error.digest ? (
              <p className="mt-2 text-[13px] text-muted">
                Reference: {error.digest}
              </p>
            ) : null}
          </div>
          <Button variant="primary" size="sm" onClick={reset}>
            <RotateCcw />
            Try again
          </Button>
        </div>
      </Panel>
    </div>
  );
}

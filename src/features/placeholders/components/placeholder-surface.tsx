import Link from "next/link";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";

/**
 * Shared framing for the Mail and Meetings routes. These surfaces are static by
 * design: no provider connection, no network calls, and no stored records.
 */
export function PlaceholderSurface({
  eyebrow,
  title,
  summary,
  previewTitle,
  children,
  scopeNote,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  previewTitle: string;
  children: React.ReactNode;
  scopeNote: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-3 animate-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="mono-label">{eyebrow}</p>
          <h1 className="truncate text-[17px] font-semibold leading-tight text-ink sm:text-lg">
            {title}
          </h1>
        </div>
        <Badge className="border-line bg-panel-alt text-muted">
          <Lock className="size-3" aria-hidden="true" />
          Placeholder
        </Badge>
      </div>

      <Panel>
        <PanelHeader title="Scope" />
        <div className="space-y-2 p-3 text-[13px] leading-relaxed text-muted">
          <p>{summary}</p>
          <p>{scopeNote}</p>
          <p>
            Track anything that needs action as a task on{" "}
            <Link
              href="/tasks"
              className="text-accent underline underline-offset-2"
            >
              the task register
            </Link>
            .
          </p>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          title={previewTitle}
          meta="Static example — not live data"
        />
        <div className="p-3">
          <div className="rounded-[8px] border border-dashed border-line-strong">
            {children}
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Illustrative layout only. Nothing here is fetched, stored, or
            refreshed.
          </p>
        </div>
      </Panel>
    </div>
  );
}

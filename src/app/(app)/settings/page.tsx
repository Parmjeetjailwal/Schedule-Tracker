import { Panel, PanelHeader } from "@/components/ui/panel";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { getPreferences } from "@/features/settings/queries";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const preferences = await getPreferences();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 animate-reveal">
      <div className="min-w-0">
        <p className="mono-label">Workspace</p>
        <h1 className="truncate text-[17px] font-semibold leading-tight text-ink sm:text-lg">
          Settings
        </h1>
      </div>

      <Panel>
        <PanelHeader title="Preferences" meta="Single user" />
        <SettingsForm preferences={preferences} />
      </Panel>

      <Panel>
        <PanelHeader title="About this workspace" />
        <div className="space-y-2 p-3 text-[12px] leading-relaxed text-muted">
          <p>
            OpsDay stores everything locally through Prisma. There is no account
            system, no telemetry, and no external service connection.
          </p>
          <p>
            Mail and Meetings are intentionally static placeholder pages. They do
            not connect to any provider and store no data.
          </p>
        </div>
      </Panel>
    </div>
  );
}

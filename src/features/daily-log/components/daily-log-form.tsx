"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, TriangleAlert } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input, Textarea } from "@/components/ui/input";
import type { DailyLogDTO } from "@/lib/dto";
import type { DayKey } from "@/lib/date";
import { saveDailyLog } from "../actions";

const logFormSchema = z.object({
  topFocus: z.string().max(200, "Keep the focus line short"),
  accomplishments: z.string().max(4000),
  blockers: z.string().max(4000),
  decisions: z.string().max(4000),
  notes: z.string().max(4000),
  handoff: z.string().max(4000),
});

type LogFormValues = z.infer<typeof logFormSchema>;

type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; at: string }
  | { status: "error"; message: string };

function toValues(log: DailyLogDTO): LogFormValues {
  return {
    topFocus: log.topFocus ?? "",
    accomplishments: log.accomplishments ?? "",
    blockers: log.blockers ?? "",
    decisions: log.decisions ?? "",
    notes: log.notes ?? "",
    handoff: log.handoff ?? "",
  };
}

/** Fixed-width status readout so the header never shifts between states. */
function SaveIndicator({ state }: { state: SaveState }) {
  const content = {
    idle: (
      <>
        <span className="size-3.5" aria-hidden="true" />
        Not saved yet
      </>
    ),
    saving: (
      <>
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Saving…
      </>
    ),
    saved: (
      <>
        <Check className="size-3.5 text-green" aria-hidden="true" />
        Saved {state.status === "saved" ? state.at : ""}
      </>
    ),
    error: (
      <>
        <TriangleAlert className="size-3.5 text-red" aria-hidden="true" />
        Not saved
      </>
    ),
  }[state.status];

  return (
    <span
      role="status"
      aria-live="polite"
      className="flex w-[8.5rem] shrink-0 items-center gap-1.5 text-[13px] text-muted"
    >
      {content}
    </span>
  );
}

export function DailyLogForm({
  date,
  log,
}: {
  date: DayKey;
  log: DailyLogDTO;
}) {
  const [state, setState] = React.useState<SaveState>(
    log.updatedAt ? { status: "saved", at: "" } : { status: "idle" },
  );

  const form = useForm<LogFormValues>({
    resolver: zodResolver(logFormSchema),
    defaultValues: toValues(log),
  });

  const values = form.watch();
  const serialized = JSON.stringify(values);
  const lastSaved = React.useRef(JSON.stringify(toValues(log)));

  React.useEffect(() => {
    form.reset(toValues(log));
    lastSaved.current = JSON.stringify(toValues(log));
    setState(log.updatedAt ? { status: "saved", at: "" } : { status: "idle" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const save = React.useCallback(async () => {
    const current = form.getValues();
    const snapshot = JSON.stringify(current);
    setState({ status: "saving" });

    const result = await saveDailyLog({ date, ...current });

    if (!result.ok) {
      setState({ status: "error", message: result.error });
      return;
    }

    lastSaved.current = snapshot;
    const now = new Date();
    setState({
      status: "saved",
      at: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    });
  }, [date, form]);

  // Autosave once typing settles, and only when something actually changed.
  React.useEffect(() => {
    if (serialized === lastSaved.current) return;
    const timer = window.setTimeout(() => {
      void save();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [serialized, save]);

  const errors = form.formState.errors;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-4 p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-muted">
          Changes save automatically as you type.
        </p>
        <div className="flex items-center gap-2">
          <SaveIndicator state={state} />
          <Button
            type="submit"
            variant={state.status === "error" ? "danger" : "outline"}
            size="sm"
            disabled={state.status === "saving"}
            className="w-24"
          >
            {state.status === "error" ? "Retry" : "Save now"}
          </Button>
        </div>
      </div>

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-[8px] border border-red/40 bg-red-soft px-3 py-2 text-[12px] text-red"
        >
          {state.message} Your text is still here — use Retry to save it.
        </p>
      ) : null}

      <Field
        label="Top focus"
        htmlFor="log-focus"
        error={errors.topFocus?.message}
        hint="The one outcome that mattered most."
      >
        <Input id="log-focus" {...form.register("topFocus")} />
      </Field>

      <div className="grid gap-4 lg:grid-cols-2">
        <Field
          label="Accomplishments"
          htmlFor="log-accomplishments"
          error={errors.accomplishments?.message}
        >
          <Textarea
            id="log-accomplishments"
            rows={6}
            placeholder="- Cleared overnight alerts"
            {...form.register("accomplishments")}
          />
        </Field>

        <Field
          label="Blockers"
          htmlFor="log-blockers"
          error={errors.blockers?.message}
        >
          <Textarea
            id="log-blockers"
            rows={6}
            placeholder="What stopped progress, and who owns it."
            {...form.register("blockers")}
          />
        </Field>

        <Field
          label="Decisions"
          htmlFor="log-decisions"
          error={errors.decisions?.message}
        >
          <Textarea
            id="log-decisions"
            rows={5}
            placeholder="Choices made and the reasoning."
            {...form.register("decisions")}
          />
        </Field>

        <Field label="Notes" htmlFor="log-notes" error={errors.notes?.message}>
          <Textarea
            id="log-notes"
            rows={5}
            placeholder="Anything worth remembering later."
            {...form.register("notes")}
          />
        </Field>
      </div>

      <Field
        label="Next-shift handoff"
        htmlFor="log-handoff"
        error={errors.handoff?.message}
        hint="What the next person on call needs to know."
      >
        <Textarea id="log-handoff" rows={4} {...form.register("handoff")} />
      </Field>
    </form>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { PreferencesDTO } from "@/lib/dto";
import { formatDuration, minutesToTime, timeToMinutes } from "@/lib/date";
import { updatePreferences } from "../actions";

const settingsFormSchema = z
  .object({
    workdayStart: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    workdayEnd: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
    weekStartsOn: z.enum(["0", "1"]),
    defaultView: z.enum(["today", "planner", "tasks", "daily-log", "insights"]),
    theme: z.enum(["light", "dark"]),
  })
  .refine(
    (values) =>
      timeToMinutes(values.workdayEnd) > timeToMinutes(values.workdayStart),
    { message: "The workday must end after it starts", path: ["workdayEnd"] },
  );

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

const VIEW_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "planner", label: "Planner" },
  { value: "tasks", label: "Tasks" },
  { value: "daily-log", label: "Daily Log" },
  { value: "insights", label: "Insights" },
] as const;

export function SettingsForm({
  preferences,
}: {
  preferences: PreferencesDTO;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      workdayStart: minutesToTime(preferences.workdayStartMinute),
      workdayEnd: minutesToTime(preferences.workdayEndMinute),
      weekStartsOn: preferences.weekStartsOn === 0 ? "0" : "1",
      defaultView:
        (preferences.defaultView as SettingsFormValues["defaultView"]) ?? "today",
      theme: preferences.theme,
    },
  });

  const values = form.watch();
  const span =
    timeToMinutes(values.workdayEnd) - timeToMinutes(values.workdayStart);

  async function onSubmit(formValues: SettingsFormValues) {
    setPending(true);
    const result = await updatePreferences({
      workdayStartMinute: timeToMinutes(formValues.workdayStart),
      workdayEndMinute: timeToMinutes(formValues.workdayEnd),
      weekStartsOn: Number(formValues.weekStartsOn),
      defaultView: formValues.defaultView,
      theme: formValues.theme,
    });
    setPending(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message ?? "Preferences saved");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 p-3">
      <fieldset className="space-y-3">
        <legend className="mono-label mb-2">Work hours</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label="Day starts"
            htmlFor="workday-start"
            error={form.formState.errors.workdayStart?.message}
          >
            <Input
              id="workday-start"
              type="time"
              {...form.register("workdayStart")}
            />
          </Field>
          <Field
            label="Day ends"
            htmlFor="workday-end"
            error={form.formState.errors.workdayEnd?.message}
          >
            <Input id="workday-end" type="time" {...form.register("workdayEnd")} />
          </Field>
          <div className="min-w-0">
            <Label className="mb-1.5">Span</Label>
            <p className="metric flex h-9 items-center text-[14px] text-muted">
              {span > 0 ? formatDuration(span) : "—"}
            </p>
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mono-label mb-2">Planning</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Week starts on" htmlFor="week-start">
            <Select
              value={values.weekStartsOn}
              onValueChange={(value) =>
                form.setValue(
                  "weekStartsOn",
                  value as SettingsFormValues["weekStartsOn"],
                )
              }
            >
              <SelectTrigger id="week-start">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Monday</SelectItem>
                <SelectItem value="0">Sunday</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field
            label="Default view"
            htmlFor="default-view"
            hint="Where the app opens from the root URL."
          >
            <Select
              value={values.defaultView}
              onValueChange={(value) =>
                form.setValue(
                  "defaultView",
                  value as SettingsFormValues["defaultView"],
                )
              }
            >
              <SelectTrigger id="default-view">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIEW_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mono-label mb-2">Appearance</legend>
        <div className="flex items-center justify-between gap-3 rounded-[8px] border border-line px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {values.theme === "dark" ? (
              <Moon className="size-4 shrink-0 text-muted" />
            ) : (
              <Sun className="size-4 shrink-0 text-muted" />
            )}
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">
                Dark dispatch board
              </p>
              <p className="truncate text-[11px] text-muted">
                Applies after saving.
              </p>
            </div>
          </div>
          <Switch
            checked={values.theme === "dark"}
            onCheckedChange={(checked) =>
              form.setValue("theme", checked ? "dark" : "light")
            }
            aria-label="Use dark theme"
          />
        </div>
      </fieldset>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={pending}
          className="min-w-32"
        >
          {pending ? <Loader2 className="animate-spin" /> : null}
          Save preferences
        </Button>
      </div>
    </form>
  );
}

import { RRule } from "rrule";
import type { DayKey } from "./date";

/**
 * Recurrence is stored as an RRULE string and evaluated in UTC.
 *
 * Day keys are converted to UTC midnight before evaluation and read back from
 * UTC parts, so results are independent of the runtime timezone.
 */

export const RECURRENCE_PRESETS = [
  { value: "", label: "Does not repeat" },
  { value: "FREQ=DAILY", label: "Every day" },
  { value: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", label: "Every weekday" },
  { value: "FREQ=WEEKLY", label: "Every week" },
  { value: "FREQ=WEEKLY;INTERVAL=2", label: "Every 2 weeks" },
  { value: "FREQ=MONTHLY", label: "Every month" },
] as const;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function keyToUtcDate(key: DayKey): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function utcDateToKey(date: Date): DayKey {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function buildRule(rule: string, anchor: DayKey): RRule {
  const options = RRule.parseString(rule);
  options.dtstart = keyToUtcDate(anchor);
  return new RRule(options);
}

export function isValidRecurrence(rule: string): boolean {
  if (!rule.trim()) return false;
  try {
    buildRule(rule, "2024-01-01");
    return true;
  } catch {
    return false;
  }
}

/** The first occurrence strictly after `afterKey`, or null when the rule ends. */
export function nextOccurrenceAfter(
  rule: string,
  afterKey: DayKey,
): DayKey | null {
  if (!isValidRecurrence(rule)) return null;
  const next = buildRule(rule, afterKey).after(keyToUtcDate(afterKey), false);
  return next ? utcDateToKey(next) : null;
}

/** Upcoming occurrences after `afterKey`, useful for previews. */
export function upcomingOccurrences(
  rule: string,
  afterKey: DayKey,
  count = 3,
): DayKey[] {
  const keys: DayKey[] = [];
  let cursor = afterKey;
  for (let index = 0; index < count; index += 1) {
    const next = nextOccurrenceAfter(rule, cursor);
    if (!next) break;
    keys.push(next);
    cursor = next;
  }
  return keys;
}

export function describeRecurrence(rule: string | null | undefined): string {
  if (!rule || !isValidRecurrence(rule)) return "Does not repeat";
  const preset = RECURRENCE_PRESETS.find((item) => item.value === rule);
  if (preset) return preset.label;
  try {
    const text = buildRule(rule, "2024-01-01").toText();
    return text.charAt(0).toUpperCase() + text.slice(1);
  } catch {
    return "Custom schedule";
  }
}

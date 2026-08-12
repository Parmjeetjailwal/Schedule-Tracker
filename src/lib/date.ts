import { format } from "date-fns";

/**
 * A calendar day in `YYYY-MM-DD` form.
 *
 * Day-scoped data is keyed by this string instead of a timestamp so a day never
 * shifts when the runtime timezone differs from the user's local timezone.
 */
export type DayKey = string;

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== "string" || !DAY_KEY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/** Converts a local `Date` to its calendar day key. */
export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Converts a day key to local midnight of that day. */
export function parseDayKey(key: DayKey): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey(): DayKey {
  return toDayKey(new Date());
}

export function addDaysToKey(key: DayKey, amount: number): DayKey {
  const date = parseDayKey(key);
  date.setDate(date.getDate() + amount);
  return toDayKey(date);
}

/** Whole days from `from` to `to`; negative when `to` precedes `from`. */
export function daysBetween(from: DayKey, to: DayKey): number {
  const start = parseDayKey(from).getTime();
  const end = parseDayKey(to).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function compareDayKeys(a: DayKey, b: DayKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function startOfWeekKey(key: DayKey, weekStartsOn = 1): DayKey {
  const date = parseDayKey(key);
  const shift = (date.getDay() - weekStartsOn + 7) % 7;
  return addDaysToKey(key, -shift);
}

export function weekKeys(startKey: DayKey, length = 7): DayKey[] {
  return Array.from({ length }, (_, index) => addDaysToKey(startKey, index));
}

/** The `length` days ending on `endKey`, oldest first. */
export function trailingKeys(endKey: DayKey, length = 7): DayKey[] {
  return Array.from({ length }, (_, index) =>
    addDaysToKey(endKey, index - (length - 1)),
  );
}

export function formatDayKey(key: DayKey, pattern = "EEE d MMM"): string {
  return format(parseDayKey(key), pattern);
}

export function isWeekendKey(key: DayKey): boolean {
  const day = parseDayKey(key).getDay();
  return day === 0 || day === 6;
}

/** Human label for a day relative to today, e.g. "Today", "Tomorrow". */
export function relativeDayLabel(key: DayKey, reference = todayKey()): string {
  const delta = daysBetween(reference, key);
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  if (delta === -1) return "Yesterday";
  return formatDayKey(key, "EEE d MMM");
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return Math.max(0, Math.min(24 * 60, hours * 60 + minutes));
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

export function minutesSinceMidnight(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

import { isDayKey, todayKey, type DayKey } from "@/lib/date";

/** Reads a `?date=` query value, falling back to today when absent or invalid. */
export function resolveDateParam(value: string | string[] | undefined): DayKey {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && isDayKey(raw) ? raw : todayKey();
}

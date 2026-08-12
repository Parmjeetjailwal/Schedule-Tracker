import { describe, expect, it } from "vitest";
import {
  addDaysToKey,
  compareDayKeys,
  daysBetween,
  formatDuration,
  isDayKey,
  minutesToTime,
  parseDayKey,
  relativeDayLabel,
  startOfWeekKey,
  timeToMinutes,
  toDayKey,
  trailingKeys,
  weekKeys,
} from "@/lib/date";

describe("day keys", () => {
  it("accepts valid calendar dates and rejects invalid ones", () => {
    expect(isDayKey("2026-08-12")).toBe(true);
    expect(isDayKey("2024-02-29")).toBe(true);
    expect(isDayKey("2025-02-29")).toBe(false);
    expect(isDayKey("2026-13-01")).toBe(false);
    expect(isDayKey("12-08-2026")).toBe(false);
    expect(isDayKey("")).toBe(false);
    expect(isDayKey(null)).toBe(false);
  });

  it("round-trips a date without shifting the calendar day", () => {
    const key = "2026-08-12";
    expect(toDayKey(parseDayKey(key))).toBe(key);
  });

  it("uses local date parts rather than UTC", () => {
    // Late-evening local times previously rolled forward when using ISO strings.
    const date = new Date(2026, 7, 12, 23, 30);
    expect(toDayKey(date)).toBe("2026-08-12");
  });

  it("adds and subtracts days across month boundaries", () => {
    expect(addDaysToKey("2026-08-31", 1)).toBe("2026-09-01");
    expect(addDaysToKey("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDaysToKey("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("measures whole days between keys", () => {
    expect(daysBetween("2026-08-10", "2026-08-12")).toBe(2);
    expect(daysBetween("2026-08-12", "2026-08-10")).toBe(-2);
    expect(daysBetween("2026-08-12", "2026-08-12")).toBe(0);
  });

  it("orders keys lexicographically", () => {
    expect(compareDayKeys("2026-08-11", "2026-08-12")).toBe(-1);
    expect(compareDayKeys("2026-08-12", "2026-08-12")).toBe(0);
    expect(compareDayKeys("2026-09-01", "2026-08-31")).toBe(1);
  });
});

describe("week helpers", () => {
  it("finds the Monday that starts the week", () => {
    // 2026-08-12 is a Wednesday.
    expect(startOfWeekKey("2026-08-12", 1)).toBe("2026-08-10");
  });

  it("supports weeks that start on Sunday", () => {
    expect(startOfWeekKey("2026-08-12", 0)).toBe("2026-08-09");
  });

  it("builds seven consecutive days", () => {
    const keys = weekKeys("2026-08-10");
    expect(keys).toHaveLength(7);
    expect(keys[0]).toBe("2026-08-10");
    expect(keys[6]).toBe("2026-08-16");
  });

  it("builds a trailing window ending on the given day", () => {
    const keys = trailingKeys("2026-08-12", 7);
    expect(keys[0]).toBe("2026-08-06");
    expect(keys[6]).toBe("2026-08-12");
  });
});

describe("relative labels", () => {
  it("names nearby days", () => {
    expect(relativeDayLabel("2026-08-12", "2026-08-12")).toBe("Today");
    expect(relativeDayLabel("2026-08-13", "2026-08-12")).toBe("Tomorrow");
    expect(relativeDayLabel("2026-08-11", "2026-08-12")).toBe("Yesterday");
    expect(relativeDayLabel("2026-08-20", "2026-08-12")).toContain("Aug");
  });
});

describe("time helpers", () => {
  it("converts between minutes and HH:MM", () => {
    expect(minutesToTime(0)).toBe("00:00");
    expect(minutesToTime(540)).toBe("09:00");
    expect(minutesToTime(1439)).toBe("23:59");
    expect(timeToMinutes("09:30")).toBe(570);
    expect(timeToMinutes("00:00")).toBe(0);
  });

  it("clamps out-of-range values", () => {
    expect(minutesToTime(-30)).toBe("00:00");
    expect(minutesToTime(2000)).toBe("24:00");
    expect(timeToMinutes("not-a-time")).toBe(0);
  });

  it("formats durations compactly", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(90)).toBe("1h 30m");
  });
});

import { describe, expect, it } from "vitest";
import {
  describeRecurrence,
  isValidRecurrence,
  nextOccurrenceAfter,
  upcomingOccurrences,
} from "@/lib/recurrence";

describe("recurrence validation", () => {
  it("accepts supported rules", () => {
    expect(isValidRecurrence("FREQ=DAILY")).toBe(true);
    expect(isValidRecurrence("FREQ=WEEKLY;BYDAY=MO,WE,FR")).toBe(true);
    expect(isValidRecurrence("FREQ=MONTHLY")).toBe(true);
  });

  it("rejects empty or malformed rules", () => {
    expect(isValidRecurrence("")).toBe(false);
    expect(isValidRecurrence("   ")).toBe(false);
    expect(isValidRecurrence("EVERY OTHER TUESDAY")).toBe(false);
  });
});

describe("next occurrence", () => {
  it("advances a daily rule by one day", () => {
    expect(nextOccurrenceAfter("FREQ=DAILY", "2026-08-12")).toBe("2026-08-13");
  });

  it("skips the weekend for a weekday rule", () => {
    // 2026-08-14 is a Friday, so the next weekday is Monday the 17th.
    expect(
      nextOccurrenceAfter("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", "2026-08-14"),
    ).toBe("2026-08-17");
  });

  it("advances a weekly rule by seven days", () => {
    expect(nextOccurrenceAfter("FREQ=WEEKLY", "2026-08-12")).toBe("2026-08-19");
  });

  it("advances a monthly rule by one month", () => {
    expect(nextOccurrenceAfter("FREQ=MONTHLY", "2026-08-12")).toBe("2026-09-12");
  });

  it("skips months without the anchor day, per RFC 5545", () => {
    // Anchored on the 31st, so September (30 days) is skipped.
    expect(nextOccurrenceAfter("FREQ=MONTHLY", "2026-08-31")).toBe("2026-10-31");
  });

  it("returns null for an invalid rule", () => {
    expect(nextOccurrenceAfter("nonsense", "2026-08-12")).toBeNull();
  });

  it("stops once a bounded rule is exhausted", () => {
    const rule = "FREQ=DAILY;COUNT=1";
    expect(nextOccurrenceAfter(rule, "2026-08-12")).toBeNull();
  });

  it("is independent of the runtime timezone", () => {
    const original = process.env.TZ;
    try {
      process.env.TZ = "Pacific/Kiritimati";
      expect(nextOccurrenceAfter("FREQ=DAILY", "2026-08-12")).toBe("2026-08-13");
      process.env.TZ = "Pacific/Niue";
      expect(nextOccurrenceAfter("FREQ=DAILY", "2026-08-12")).toBe("2026-08-13");
    } finally {
      process.env.TZ = original;
    }
  });
});

describe("upcoming occurrences", () => {
  it("lists the next few dates in order", () => {
    expect(upcomingOccurrences("FREQ=DAILY", "2026-08-12", 3)).toEqual([
      "2026-08-13",
      "2026-08-14",
      "2026-08-15",
    ]);
  });

  it("returns an empty list for an invalid rule", () => {
    expect(upcomingOccurrences("nope", "2026-08-12")).toEqual([]);
  });
});

describe("descriptions", () => {
  it("uses friendly labels for presets", () => {
    expect(describeRecurrence("FREQ=DAILY")).toBe("Every day");
    expect(describeRecurrence("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR")).toBe(
      "Every weekday",
    );
  });

  it("falls back for missing or unknown rules", () => {
    expect(describeRecurrence(null)).toBe("Does not repeat");
    expect(describeRecurrence("")).toBe("Does not repeat");
    expect(describeRecurrence("garbage")).toBe("Does not repeat");
  });
});

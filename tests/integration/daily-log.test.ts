// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const { prisma } = await import("@/lib/db");
const { saveDailyLog } = await import("@/features/daily-log/actions");
const { getDailyLog } = await import("@/features/daily-log/queries");
const { updatePreferences, setTheme } = await import("@/features/settings/actions");
const { getPreferences } = await import("@/features/settings/queries");

beforeEach(async () => {
  await prisma.dailyLog.deleteMany();
  await prisma.userPreference.deleteMany();
});

describe("daily log persistence", () => {
  it("creates an entry and reads it back", async () => {
    const result = await saveDailyLog({
      date: "2026-08-12",
      topFocus: "Stabilise the payments error rate",
      accomplishments: "- Rolled back the gateway release",
      blockers: "Peering request still pending",
      decisions: "Hold the Terraform rollout",
      notes: "Alert noise from the legacy cluster",
      handoff: "Watch the payments dashboard after 22:00",
    });

    expect(result.ok).toBe(true);

    const log = await getDailyLog("2026-08-12");
    expect(log.topFocus).toBe("Stabilise the payments error rate");
    expect(log.handoff).toContain("payments dashboard");
    expect(log.updatedAt).not.toBeNull();
  });

  it("keeps a single row per date when saved repeatedly", async () => {
    await saveDailyLog({ date: "2026-08-12", notes: "First pass" });
    await saveDailyLog({ date: "2026-08-12", notes: "Second pass" });

    expect(await prisma.dailyLog.count()).toBe(1);
    expect((await getDailyLog("2026-08-12")).notes).toBe("Second pass");
  });

  it("stores separate entries for different days", async () => {
    await saveDailyLog({ date: "2026-08-12", notes: "Wednesday" });
    await saveDailyLog({ date: "2026-08-13", notes: "Thursday" });

    expect(await prisma.dailyLog.count()).toBe(2);
    expect((await getDailyLog("2026-08-12")).notes).toBe("Wednesday");
    expect((await getDailyLog("2026-08-13")).notes).toBe("Thursday");
  });

  it("returns an empty entry for a day that was never written", async () => {
    const log = await getDailyLog("2026-01-01");
    expect(log.date).toBe("2026-01-01");
    expect(log.topFocus).toBeNull();
    expect(log.updatedAt).toBeNull();
  });

  it("rejects an invalid date without writing", async () => {
    const result = await saveDailyLog({ date: "not-a-date", notes: "x" });
    expect(result.ok).toBe(false);
    expect(await prisma.dailyLog.count()).toBe(0);
  });

  it("normalises blank fields to null", async () => {
    await saveDailyLog({ date: "2026-08-12", notes: "", blockers: "   " });
    const log = await getDailyLog("2026-08-12");
    expect(log.notes).toBeNull();
    expect(log.blockers).toBeNull();
  });
});

describe("preferences", () => {
  it("falls back to defaults before anything is saved", async () => {
    const preferences = await getPreferences();
    expect(preferences.workdayStartMinute).toBe(540);
    expect(preferences.theme).toBe("light");
  });

  it("saves and reloads preferences", async () => {
    const result = await updatePreferences({
      workdayStartMinute: 480,
      workdayEndMinute: 1020,
      weekStartsOn: 0,
      defaultView: "planner",
      theme: "dark",
    });
    expect(result.ok).toBe(true);

    const preferences = await getPreferences();
    expect(preferences.workdayStartMinute).toBe(480);
    expect(preferences.weekStartsOn).toBe(0);
    expect(preferences.defaultView).toBe("planner");
    expect(preferences.theme).toBe("dark");
  });

  it("rejects a workday that ends before it starts", async () => {
    const result = await updatePreferences({
      workdayStartMinute: 1020,
      workdayEndMinute: 480,
      weekStartsOn: 1,
      defaultView: "today",
      theme: "light",
    });
    expect(result.ok).toBe(false);
    expect(await prisma.userPreference.count()).toBe(0);
  });
});

describe("theme toggle", () => {
  it("stores the theme when no preferences row exists yet", async () => {
    const result = await setTheme("dark");
    expect(result.ok).toBe(true);
    expect((await getPreferences()).theme).toBe("dark");
  });

  it("switches back to light without touching other settings", async () => {
    await updatePreferences({
      workdayStartMinute: 480,
      workdayEndMinute: 1020,
      weekStartsOn: 0,
      defaultView: "planner",
      theme: "dark",
    });

    await setTheme("light");

    const preferences = await getPreferences();
    expect(preferences.theme).toBe("light");
    expect(preferences.workdayStartMinute).toBe(480);
    expect(preferences.defaultView).toBe("planner");
  });

  it("rejects an unsupported theme", async () => {
    const result = await setTheme("neon");
    expect(result.ok).toBe(false);
  });
});

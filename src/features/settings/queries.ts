import { prisma } from "@/lib/db";
import { DEFAULT_PREFERENCES } from "@/lib/constants";
import type { PreferencesDTO } from "@/lib/dto";

export async function getPreferences(): Promise<PreferencesDTO> {
  const record = await prisma.userPreference.findUnique({
    where: { id: "singleton" },
  });

  if (!record) {
    return {
      ...DEFAULT_PREFERENCES,
      theme: DEFAULT_PREFERENCES.theme as "light" | "dark",
    };
  }

  return {
    workdayStartMinute: record.workdayStartMinute,
    workdayEndMinute: record.workdayEndMinute,
    weekStartsOn: record.weekStartsOn,
    defaultView: record.defaultView,
    theme: record.theme === "dark" ? "dark" : "light",
  };
}

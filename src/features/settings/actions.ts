"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import type { ActionResult } from "@/lib/dto";
import { preferencesSchema } from "@/lib/validation";

export async function updatePreferences(
  input: unknown,
): Promise<ActionResult> {
  try {
    const values = preferencesSchema.parse(input);

    await prisma.userPreference.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...values },
      update: values,
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "Preferences saved" };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        ok: false,
        error: error.issues[0]?.message ?? "Please check the settings.",
      };
    }
    console.error("[opsday] updatePreferences failed:", error);
    return { ok: false, error: "Could not save preferences." };
  }
}

/** Standalone theme switch used by the toggle in the app shell. */
export async function setTheme(input: unknown): Promise<ActionResult> {
  try {
    const theme = z.enum(["light", "dark"]).parse(input);

    await prisma.userPreference.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", theme },
      update: { theme },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: theme === "dark" ? "Dark theme" : "Light theme" };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { ok: false, error: "Unsupported theme." };
    }
    console.error("[opsday] setTheme failed:", error);
    return { ok: false, error: "Could not change the theme." };
  }
}

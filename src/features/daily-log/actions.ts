"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import type { ActionResult } from "@/lib/dto";
import { dailyLogSchema } from "@/lib/validation";

export async function saveDailyLog(
  input: unknown,
): Promise<ActionResult<string>> {
  try {
    const values = dailyLogSchema.parse(input);

    const log = await prisma.dailyLog.upsert({
      where: { date: values.date },
      create: values,
      update: {
        topFocus: values.topFocus,
        accomplishments: values.accomplishments,
        blockers: values.blockers,
        decisions: values.decisions,
        notes: values.notes,
        handoff: values.handoff,
      },
    });

    revalidatePath("/daily-log");
    revalidatePath("/today");

    return { ok: true, data: log.updatedAt.toISOString(), message: "Saved" };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        ok: false,
        error: error.issues[0]?.message ?? "Please check the entry.",
      };
    }
    console.error("[opsday] saveDailyLog failed:", error);
    return { ok: false, error: "Could not save the log. Please try again." };
  }
}

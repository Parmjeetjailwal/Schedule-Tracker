import { prisma } from "@/lib/db";
import type { DayKey } from "@/lib/date";
import type { DailyLogDTO } from "@/lib/dto";

export async function getDailyLog(date: DayKey): Promise<DailyLogDTO> {
  const log = await prisma.dailyLog.findUnique({ where: { date } });

  return {
    date,
    topFocus: log?.topFocus ?? null,
    accomplishments: log?.accomplishments ?? null,
    blockers: log?.blockers ?? null,
    decisions: log?.decisions ?? null,
    notes: log?.notes ?? null,
    handoff: log?.handoff ?? null,
    updatedAt: log?.updatedAt ? log.updatedAt.toISOString() : null,
  };
}

export async function getRecentLogDates(limit = 10): Promise<DayKey[]> {
  const logs = await prisma.dailyLog.findMany({
    orderBy: { date: "desc" },
    take: limit,
    select: { date: true },
  });
  return logs.map((log) => log.date);
}

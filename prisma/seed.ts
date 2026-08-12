import { PrismaClient } from "@prisma/client";
import { addDaysToKey, isWeekendKey, todayKey } from "../src/lib/date";

const prisma = new PrismaClient();

/** Deterministic PRNG so repeated seeds produce the same demo dataset. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

const random = createRandom(20_260_812);

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(random() * items.length)];
}

interface TaskTemplate {
  title: string;
  category: string;
  priority: "P0" | "P1" | "P2" | "P3";
  estimateMinutes: number;
  description?: string;
  tags?: string[];
  recurrenceRule?: string;
}

const TEMPLATES: TaskTemplate[] = [
  {
    title: "Triage overnight alerts in the on-call queue",
    category: "Incident",
    priority: "P1",
    estimateMinutes: 45,
    description:
      "Review PagerDuty overnight alerts, close noise, and escalate anything still impacting customers.",
    tags: ["on-call", "triage"],
    recurrenceRule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  },
  {
    title: "Investigate elevated 5xx rate on payments API",
    category: "Incident",
    priority: "P0",
    estimateMinutes: 90,
    description:
      "Error rate crossed 2% for 15 minutes. Correlate with the gateway deploy and confirm rollback safety.",
    tags: ["payments", "sev2"],
  },
  {
    title: "Post-incident review: eu-west-1 latency spike",
    category: "Incident",
    priority: "P1",
    estimateMinutes: 60,
    tags: ["postmortem"],
  },
  {
    title: "Approve change request CHG-4821 (VPC peering)",
    category: "Change",
    priority: "P1",
    estimateMinutes: 30,
    description: "Validate blast radius, rollback plan, and maintenance window.",
    tags: ["cab"],
  },
  {
    title: "Roll out Terraform module v2.3 to staging",
    category: "Change",
    priority: "P2",
    estimateMinutes: 75,
    tags: ["terraform", "iac"],
  },
  {
    title: "Patch AKS node pool to 1.30.4",
    category: "Maintenance",
    priority: "P1",
    estimateMinutes: 120,
    description: "Drain nodes in waves, verify workloads, then update the baseline image.",
    tags: ["aks", "patching"],
  },
  {
    title: "Rotate expiring TLS certificates on edge gateways",
    category: "Maintenance",
    priority: "P0",
    estimateMinutes: 60,
    tags: ["security", "certs"],
  },
  {
    title: "Review monthly cloud spend anomalies",
    category: "Maintenance",
    priority: "P2",
    estimateMinutes: 45,
    tags: ["finops"],
  },
  {
    title: "Chase vendor on support ticket #88213",
    category: "Follow-up",
    priority: "P2",
    estimateMinutes: 20,
    tags: ["vendor"],
  },
  {
    title: "Follow up with SecOps on open IAM findings",
    category: "Follow-up",
    priority: "P1",
    estimateMinutes: 30,
    tags: ["iam", "security"],
  },
  {
    title: "Update failover runbook after the DR drill",
    category: "Documentation",
    priority: "P2",
    estimateMinutes: 60,
    tags: ["runbook", "dr"],
  },
  {
    title: "Document the new alert routing policy",
    category: "Documentation",
    priority: "P3",
    estimateMinutes: 45,
    tags: ["alerting"],
  },
  {
    title: "Finish Well-Architected reliability module",
    category: "Learning",
    priority: "P3",
    estimateMinutes: 50,
    tags: ["learning"],
  },
  {
    title: "Prepare 1:1 notes for the platform team",
    category: "Personal",
    priority: "P2",
    estimateMinutes: 25,
    tags: ["people"],
  },
  {
    title: "Block time for gym session",
    category: "Personal",
    priority: "P3",
    estimateMinutes: 60,
    tags: ["health"],
  },
  {
    title: "Plan next quarter capacity forecast",
    category: "Personal",
    priority: "P2",
    estimateMinutes: 40,
    tags: ["planning"],
  },
];

const BLOCKED_REASONS = [
  "Waiting on the network team to open the peering request.",
  "Blocked on vendor response for the replacement appliance.",
  "Needs change advisory board approval before the window opens.",
];

const SUBTASKS: Record<string, string[]> = {
  Incident: ["Confirm blast radius", "Post status update", "Capture timeline"],
  Change: ["Check rollback plan", "Notify stakeholders"],
  Maintenance: ["Snapshot current state", "Verify health checks"],
  Documentation: ["Draft outline", "Request review"],
};

interface BlockTemplate {
  label: string;
  kind: string;
  startMinute: number;
  endMinute: number;
}

const WEEKDAY_BLOCKS: BlockTemplate[] = [
  { label: "Ops triage & alert review", kind: "OPS", startMinute: 540, endMinute: 585 },
  { label: "Team standup", kind: "MEETING", startMinute: 600, endMinute: 615 },
  { label: "Deep work block", kind: "FOCUS", startMinute: 630, endMinute: 750 },
  { label: "Lunch", kind: "BREAK", startMinute: 780, endMinute: 825 },
  { label: "Change review window", kind: "MEETING", startMinute: 840, endMinute: 900 },
  { label: "Admin, mail & follow-ups", kind: "ADMIN", startMinute: 960, endMinute: 1020 },
];

const LOGS = [
  {
    topFocus: "Stabilise the payments error rate and close the change backlog.",
    accomplishments:
      "- Rolled back the gateway release and confirmed error rate back under 0.3%\n- Cleared 6 overnight alerts, 2 escalated to the platform team\n- Approved CHG-4821 with a tightened rollback plan",
    blockers:
      "Peering request still pending with the network team; follow up tomorrow morning.",
    decisions:
      "Agreed to hold the Terraform v2.3 rollout until staging soak passes 24h.",
    notes: "Alert noise is concentrated in the legacy ingest cluster.",
    handoff: "Watch the payments dashboard after 22:00; runbook link in the incident channel.",
  },
  {
    topFocus: "Finish node pool patching without customer impact.",
    accomplishments:
      "- Patched 2 of 3 AKS node pools\n- Verified workload health after each wave\n- Updated the DR runbook with the new drain sequence",
    blockers: "Third node pool waiting on the maintenance window at 23:00.",
    decisions: "Standardised on wave-based draining for all future patch cycles.",
    notes: "Capacity headroom is tighter than expected during drains.",
    handoff: "Final node pool drains overnight; verify pod counts in the morning.",
  },
  {
    topFocus: "Reduce follow-up debt and tighten alert routing.",
    accomplishments:
      "- Closed 4 long-running follow-ups\n- Rewrote the alert routing policy draft\n- Reviewed monthly spend anomalies with FinOps",
    blockers: "None.",
    decisions: "Alerts below P2 will route to the queue instead of paging.",
    notes: "Spend anomaly was a one-off from the load test environment.",
    handoff: "Nothing urgent outstanding.",
  },
];

async function main() {
  console.log("Clearing existing data...");
  await prisma.taskTag.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.timeBlock.deleteMany();
  await prisma.task.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.dailyLog.deleteMany();
  await prisma.userPreference.deleteMany();

  await prisma.userPreference.create({
    data: {
      id: "singleton",
      workdayStartMinute: 540,
      workdayEndMinute: 1080,
      weekStartsOn: 1,
      defaultView: "today",
      theme: "light",
    },
  });

  const tagNames = [
    ...new Set(TEMPLATES.flatMap((template) => template.tags ?? [])),
  ];
  await prisma.tag.createMany({
    data: tagNames.map((name) => ({ name })),
  });
  const tags = await prisma.tag.findMany();
  const tagIdByName = new Map(tags.map((tag) => [tag.name, tag.id]));

  const today = todayKey();
  // Nine past days, today, and four planned days ahead.
  const days = Array.from({ length: 14 }, (_, index) =>
    addDaysToKey(today, index - 9),
  );

  let created = 0;

  for (const date of days) {
    const isPast = date < today;
    const isToday = date === today;
    const weekend = isWeekendKey(date);
    const taskCount = weekend ? 2 : isToday ? 7 : isPast ? 5 : 4;

    const dayTemplates = [...TEMPLATES]
      .sort(() => random() - 0.5)
      .slice(0, taskCount);

    for (const [index, template] of dayTemplates.entries()) {
      let status = "PLANNED";
      let completedAt: Date | null = null;
      let actualMinutes: number | null = null;
      let blockedReason: string | null = null;

      if (isPast) {
        const roll = random();
        if (roll < 0.78) {
          status = "DONE";
        } else if (roll < 0.9) {
          status = "BLOCKED";
          blockedReason = pick(BLOCKED_REASONS);
        } else {
          status = "IN_PROGRESS";
        }
      } else if (isToday) {
        const roll = random();
        if (roll < 0.32) {
          status = "DONE";
        } else if (roll < 0.5) {
          status = "IN_PROGRESS";
        } else if (roll < 0.62) {
          status = "BLOCKED";
          blockedReason = pick(BLOCKED_REASONS);
        } else {
          status = "PLANNED";
        }
      }

      if (status === "DONE") {
        const drift = Math.round((random() - 0.4) * template.estimateMinutes * 0.5);
        actualMinutes = Math.max(5, template.estimateMinutes + drift);
        const [year, month, day] = date.split("-").map(Number);
        completedAt = new Date(
          year,
          month - 1,
          day,
          9 + Math.floor(random() * 8),
          Math.floor(random() * 60),
        );
      }

      const task = await prisma.task.create({
        data: {
          title: template.title,
          description: template.description ?? null,
          status,
          priority: template.priority,
          category: template.category,
          plannedDate: date,
          dueDate: random() < 0.4 ? addDaysToKey(date, 2) : null,
          estimateMinutes: template.estimateMinutes,
          actualMinutes,
          blockedReason,
          recurrenceRule: template.recurrenceRule ?? null,
          completedAt,
          carriedCount: isPast && status !== "DONE" && random() < 0.5 ? 1 : 0,
          sortOrder: index,
        },
      });
      created += 1;

      const templateTags = template.tags ?? [];
      if (templateTags.length > 0) {
        await prisma.taskTag.createMany({
          data: templateTags
            .map((name) => tagIdByName.get(name))
            .filter((id): id is string => Boolean(id))
            .map((tagId) => ({ taskId: task.id, tagId })),
        });
      }

      const subtaskTitles = SUBTASKS[template.category];
      if (subtaskTitles && random() < 0.55) {
        await prisma.subtask.createMany({
          data: subtaskTitles.map((title, subIndex) => ({
            taskId: task.id,
            title,
            done: status === "DONE" || (isPast && subIndex === 0),
            sortOrder: subIndex,
          })),
        });
      }
    }

    if (!weekend) {
      const blocks = WEEKDAY_BLOCKS.filter(() => random() < 0.85);
      await prisma.timeBlock.createMany({
        data: blocks.map((block) => ({ ...block, date })),
      });
    }

    if (date <= today && !weekend) {
      const log = LOGS[Math.abs(days.indexOf(date)) % LOGS.length];
      await prisma.dailyLog.create({ data: { date, ...log } });
    }
  }

  // Give a few time blocks a concrete task so the timeline links through.
  const todaysBlocks = await prisma.timeBlock.findMany({ where: { date: today } });
  const todaysTasks = await prisma.task.findMany({
    where: { plannedDate: today },
    orderBy: { sortOrder: "asc" },
  });
  for (const [index, block] of todaysBlocks.entries()) {
    const task = todaysTasks[index];
    if (task && ["FOCUS", "OPS"].includes(block.kind)) {
      await prisma.timeBlock.update({
        where: { id: block.id },
        data: { taskId: task.id },
      });
    }
  }

  // A small backlog that is not tied to any specific day.
  await prisma.task.createMany({
    data: [
      {
        title: "Draft the Q3 reliability roadmap",
        description: "Pull SLO breaches from the last quarter and propose focus areas.",
        status: "BACKLOG",
        priority: "P2",
        category: "Documentation",
        estimateMinutes: 90,
        sortOrder: 0,
      },
      {
        title: "Evaluate managed Prometheus migration",
        status: "BACKLOG",
        priority: "P3",
        category: "Learning",
        estimateMinutes: 120,
        sortOrder: 1,
      },
      {
        title: "Automate certificate expiry reporting",
        status: "BACKLOG",
        priority: "P1",
        category: "Maintenance",
        estimateMinutes: 150,
        sortOrder: 2,
      },
    ],
  });

  console.log(`Seeded ${created + 3} tasks across ${days.length} days.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

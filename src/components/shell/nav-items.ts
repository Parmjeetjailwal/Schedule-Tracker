import {
  CalendarRange,
  Gauge,
  ListChecks,
  Mail,
  NotebookPen,
  Settings,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  code: string;
  icon: LucideIcon;
  hint: string;
  /** Routes that intentionally ship as static placeholders. */
  placeholder?: boolean;
  /** Shown in the mobile bottom navigation. */
  primary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/today",
    label: "Today",
    code: "01",
    icon: Gauge,
    hint: "Daily command center",
    primary: true,
  },
  {
    href: "/planner",
    label: "Planner",
    code: "02",
    icon: CalendarRange,
    hint: "Week strip and time blocks",
    primary: true,
  },
  {
    href: "/tasks",
    label: "Tasks",
    code: "03",
    icon: ListChecks,
    hint: "All personal and ops work",
    primary: true,
  },
  {
    href: "/mail",
    label: "Mail",
    code: "04",
    icon: Mail,
    hint: "Placeholder surface",
    placeholder: true,
  },
  {
    href: "/meetings",
    label: "Meetings",
    code: "05",
    icon: Users,
    hint: "Placeholder surface",
    placeholder: true,
  },
  {
    href: "/daily-log",
    label: "Daily Log",
    code: "06",
    icon: NotebookPen,
    hint: "Accomplishments and handoff",
    primary: true,
  },
  {
    href: "/insights",
    label: "Insights",
    code: "07",
    icon: TrendingUp,
    hint: "Weekly productivity",
    primary: true,
  },
  {
    href: "/settings",
    label: "Settings",
    code: "08",
    icon: Settings,
    hint: "Workday and appearance",
  },
];

function byHref(href: string): NavItem {
  const item = NAV_ITEMS.find((entry) => entry.href === href);
  if (!item) throw new Error(`Unknown nav route: ${href}`);
  return item;
}

/** Sidebar sections, ordered the way the day actually runs. */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Plan", items: [byHref("/today"), byHref("/planner")] },
  {
    label: "Execute",
    items: [byHref("/tasks"), byHref("/mail"), byHref("/meetings")],
  },
  { label: "Review", items: [byHref("/daily-log"), byHref("/insights")] },
  { label: "System", items: [byHref("/settings")] },
];

export const PRIMARY_NAV = NAV_ITEMS.filter((item) => item.primary);

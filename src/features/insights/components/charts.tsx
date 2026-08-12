"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDuration } from "@/lib/date";

const AXIS = {
  stroke: "var(--muted)",
  fontSize: 10,
  fontFamily: "var(--font-plex-mono)",
} as const;

const TOOLTIP_STYLE = {
  backgroundColor: "var(--panel)",
  border: "1px solid var(--line)",
  borderRadius: 4,
  fontSize: 12,
  fontFamily: "var(--font-archivo)",
  color: "var(--ink)",
} as const;

export interface EffortPoint {
  label: string;
  planned: number;
  actual: number;
}

export function EffortChart({ data }: { data: EffortPoint[] }) {
  return (
    <div className="h-56 w-full p-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} {...AXIS} />
          <YAxis tickLine={false} axisLine={false} width={40} {...AXIS} />
          <RechartsTooltip
            cursor={{ fill: "var(--panel-alt)" }}
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              formatDuration(Number(value ?? 0)),
              name === "planned" ? "Planned" : "Actual",
            ]}
          />
          <Bar dataKey="planned" fill="var(--accent)" radius={[2, 2, 0, 0]} />
          <Bar dataKey="actual" fill="var(--orange)" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface CompletionPoint {
  label: string;
  rate: number;
  done: number;
  total: number;
}

export function CompletionChart({ data }: { data: CompletionPoint[] }) {
  return (
    <div className="h-56 w-full p-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} {...AXIS} />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            width={40}
            {...AXIS}
          />
          <RechartsTooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, _name, item) => {
              const point = item?.payload as CompletionPoint | undefined;
              return [
                `${Number(value ?? 0)}% (${point?.done ?? 0}/${point?.total ?? 0})`,
                "Completion",
              ];
            }}
          />
          <Line
            type="monotone"
            dataKey="rate"
            stroke="var(--green)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--green)" }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface CategoryPoint {
  category: string;
  total: number;
  done: number;
}

const CATEGORY_COLORS = [
  "var(--accent)",
  "var(--orange)",
  "var(--green)",
  "var(--red)",
  "var(--muted)",
];

export function CategoryChart({ data }: { data: CategoryPoint[] }) {
  return (
    <div className="h-64 w-full p-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 12, bottom: 0, left: 8 }}
        >
          <CartesianGrid stroke="var(--line)" horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} {...AXIS} />
          <YAxis
            type="category"
            dataKey="category"
            tickLine={false}
            axisLine={false}
            width={86}
            {...AXIS}
          />
          <RechartsTooltip
            cursor={{ fill: "var(--panel-alt)" }}
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, _name, item) => {
              const point = item?.payload as CategoryPoint | undefined;
              return [
                `${Number(value ?? 0)} tasks (${point?.done ?? 0} done)`,
                point?.category ?? "Category",
              ];
            }}
          />
          <Bar dataKey="total" radius={[0, 2, 2, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={entry.category}
                fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

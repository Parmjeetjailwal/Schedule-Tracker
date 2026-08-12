import { cn } from "@/lib/utils";

/** Compact metric readout used across the dispatch panels. */
export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "accent" | "orange" | "red" | "green";
  className?: string;
}) {
  const tones = {
    default: "text-ink",
    accent: "text-accent",
    orange: "text-orange",
    red: "text-red",
    green: "text-green",
  } as const;

  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate text-[13px] font-medium text-muted">{label}</p>
      <p
        className={cn(
          "metric mt-2 text-2xl font-semibold leading-none",
          tones[tone],
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-2 truncate text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

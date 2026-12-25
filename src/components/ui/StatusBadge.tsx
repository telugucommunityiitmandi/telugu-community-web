import type { ComputedStatus, EventDisplayStatus, ManualStatus } from "@/lib/types";
import { getEventStatusLabel } from "@/lib/labels";

interface StatusBadgeProps {
  status: EventDisplayStatus | ComputedStatus | "cancelled" | "deleted";
  chip?: Exclude<ManualStatus, "cancelled"> | null;
}

export function StatusBadge({ status, chip }: StatusBadgeProps) {
  if (status === "deleted") {
    return (
      <span className="inline-flex min-h-8 items-center border border-border bg-surface px-2.5 text-xs font-semibold text-muted">
        Deleted
      </span>
    );
  }
  const computed = typeof status === "string" ? status : status.computed;
  const manual = typeof status === "string" ? null : status.manual;
  const label = manual === "cancelled" || status === "cancelled"
    ? getEventStatusLabel("cancelled")
    : getEventStatusLabel(computed);
  const statusChip = chip ?? (manual === "delayed" || manual === "rescheduled" ? manual : null);
  const statusClasses = label === "Cancelled"
    ? "border-accent bg-bg text-accent"
    : label === "Live Now"
      ? "border-gold-text bg-gold-soft text-gold-text"
      : "border-border bg-surface text-muted";

  return (
    <span className="flex flex-wrap items-center gap-2 text-xs font-semibold">
      <span className={`inline-flex min-h-8 items-center border px-2.5 ${statusClasses}`}>
        {label}
      </span>
      {statusChip && (
        <span className="inline-flex min-h-8 items-center border border-gold-text bg-gold-soft px-2.5 text-gold-text">
          {getEventStatusLabel(statusChip)}
        </span>
      )}
    </span>
  );
}

import { formatIST } from "@/lib/time";

interface DateTileProps {
  iso: string;
}

export function DateTile({ iso }: DateTileProps) {
  return (
    <time
      className="inline-flex min-w-16 flex-col items-center border border-border bg-surface px-3 py-2 text-center"
      dateTime={iso}
    >
      <span className="text-xs font-semibold uppercase tracking-wide text-accent">
        {formatIST(iso, { month: "short" })}
      </span>
      <span className="serif text-2xl font-semibold leading-tight text-text">
        {formatIST(iso, { day: "2-digit" })}
      </span>
    </time>
  );
}

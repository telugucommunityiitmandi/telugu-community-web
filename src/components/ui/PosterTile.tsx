import Link from "next/link";
import type { ReactNode } from "react";
import { Te } from "@/components/ui/Te";

type PosterTone = "plain" | "sand" | "inverse";

interface PosterTileProps {
  title: string;
  titleTe?: string;
  meta?: ReactNode;
  href?: string;
  tone?: PosterTone;
}

const toneClasses: Record<PosterTone, string> = {
  plain: "border-border bg-bg text-text",
  sand: "border-border bg-surface text-text",
  inverse: "surface-inverse border-dark bg-dark text-on-inverse",
};

export function PosterTile({
  title,
  titleTe,
  meta,
  href,
  tone = "sand",
}: PosterTileProps) {
  return (
    <article className={`border p-5 ${toneClasses[tone]}`}>
      <h3 className="serif text-2xl font-semibold leading-tight">
        {href ? <Link className="underline decoration-transparent underline-offset-4 hover:decoration-accent" href={href}>{title}</Link> : title}
      </h3>
      {titleTe && <Te className="mt-1 opacity-90">{titleTe}</Te>}
      {meta && (
        <div className={`mt-3 text-sm ${tone === "inverse" ? "text-on-inverse" : "text-muted"}`}>
          {meta}
        </div>
      )}
    </article>
  );
}

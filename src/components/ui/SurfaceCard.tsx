import { createElement, type ElementType, type ReactNode } from "react";

type SurfaceTone = "plain" | "sand" | "inverse";

interface SurfaceCardProps {
  tone?: SurfaceTone;
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

const toneClasses: Record<SurfaceTone, string> = {
  plain: "border-border bg-bg text-text",
  sand: "border-border bg-surface text-text",
  inverse: "surface-inverse border-dark bg-dark text-on-inverse",
};

export function SurfaceCard({
  tone = "plain",
  as = "div",
  className = "",
  children,
}: SurfaceCardProps) {
  return createElement(
    as,
    { className: `border p-5 sm:p-6 ${toneClasses[tone]} ${className}`.trim() },
    children,
  );
}

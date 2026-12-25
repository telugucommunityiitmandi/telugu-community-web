import type { ReactNode } from "react";
import Muggu from "@/components/ui/Muggu";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="relative isolate overflow-hidden border border-border bg-surface px-6 py-10 text-center">
      <Muggu className="pointer-events-none absolute -right-10 -top-14 -z-10 w-48 text-gold opacity-20" />
      <h2 className="serif text-2xl font-semibold">{title}</h2>
      {description && <div className="mx-auto mt-2 max-w-xl text-sm text-muted">{description}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

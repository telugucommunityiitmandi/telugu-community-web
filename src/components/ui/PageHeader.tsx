import type { ReactNode } from "react";
import { Te } from "@/components/ui/Te";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  titleTe?: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  titleTe,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-6 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {eyebrow && <p className="eb">{eyebrow}</p>}
        <h1 className="serif mt-2 text-4xl font-semibold leading-tight sm:text-5xl">
          {title}
        </h1>
        {titleTe && <Te className="mt-1 text-muted">{titleTe}</Te>}
        {description && <div className="mt-3 max-w-2xl text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

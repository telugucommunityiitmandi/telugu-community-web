import type { ReactNode } from "react";

interface TeProps {
  children?: ReactNode;
  className?: string;
}

export function Te({ children, className = "" }: TeProps) {
  if (children === null || children === undefined || children === "") return null;

  return (
    <span lang="te" className={`te ${className}`.trim()}>
      {children}
    </span>
  );
}

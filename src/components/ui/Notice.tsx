import type { ReactNode } from "react";

type NoticeTone = "info" | "success" | "warning" | "error";

interface NoticeProps {
  tone: NoticeTone;
  title?: string;
  children: ReactNode;
}

const toneClasses: Record<NoticeTone, string> = {
  info: "border-accent bg-surface text-text",
  success: "border-gold-text bg-gold-soft text-text",
  warning: "border-gold-text bg-gold-soft text-text",
  error: "border-accent bg-bg text-accent",
};

export function Notice({ tone, title, children }: NoticeProps) {
  return (
    <div
      className={`border-l-4 px-4 py-3 ${toneClasses[tone]}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? "mt-1 text-sm" : "text-sm"}>{children}</div>
    </div>
  );
}

"use client";

import { useRef, type KeyboardEvent } from "react";

interface TabItem {
  id: string;
  label: string;
  badge?: number;
}

interface TabsProps {
  tabs: readonly TabItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  variant?: "underline" | "pill";
  wrap?: boolean;
}

export function Tabs({
  tabs,
  value,
  onChange,
  label,
  variant = "underline",
  wrap = false,
}: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (!nextTab) return;
    onChange(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      className={variant === "pill"
        ? `flex gap-2 ${wrap ? "flex-wrap" : "overflow-x-auto"}`
        : `flex ${wrap ? "flex-wrap" : "overflow-x-auto"} border-b border-border`}
      role="tablist"
      aria-label={label}
    >
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(element) => { tabRefs.current[index] = element; }}
          id={`tab-${tab.id}`}
          className={variant === "pill"
            ? `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
              value === tab.id
                ? "border-accent bg-accent text-on-inverse"
                : "border-border-strong bg-bg text-text hover:bg-surface"
            }`
            : `inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${
              value === tab.id
                ? "border-accent text-accent"
                : "border-transparent text-muted hover:text-text"
            }`}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          aria-controls={`panel-${tab.id}`}
          tabIndex={value === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          {tab.label}
          {typeof tab.badge === "number" && tab.badge > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-gold-soft px-1.5 py-0.5 text-xs font-semibold text-gold-text">
              <span aria-hidden="true">{tab.badge}</span>
              <span className="sr-only">{tab.badge} unread</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

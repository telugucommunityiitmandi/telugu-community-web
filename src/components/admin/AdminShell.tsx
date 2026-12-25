"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { Tabs } from "@/components/ui/Tabs";
import { useAdminFeedback, AdminFeedbackProvider } from "@/components/admin/AdminFeedback";
import { AdminDataProvider } from "@/components/admin/useAdminData";
import { getRoleLabel } from "@/lib/labels";
import { isDemo, useUnreadCount, useViewer } from "@/lib/seams/viewer";

export type AdminTabId =
  | "festivals"
  | "registrations"
  | "teams"
  | "volunteers"
  | "complaints"
  | "committee";

export interface AdminTabDefinition {
  id: AdminTabId;
  label: string;
  content: ReactNode;
}

function FeedbackBar() {
  const { feedback, clear } = useAdminFeedback();
  if (!feedback) return null;
  return (
    <div
      className="mt-4 flex min-h-11 items-center gap-3 border border-border bg-surface px-3 py-2 text-sm text-text"
      role={feedback.tone === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {feedback.tone === "error"
        ? <CircleAlert className="size-5 shrink-0 text-accent" aria-hidden="true" />
        : <CheckCircle2 className="size-5 shrink-0 text-gold-text" aria-hidden="true" />}
      <span className="min-w-0 flex-1">{feedback.message}</span>
      <button
        type="button"
        className="inline-flex min-h-11 min-w-11 items-center justify-center text-muted hover:text-text"
        aria-label="Dismiss notification"
        onClick={clear}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ShellContent({ tabs }: { tabs: readonly AdminTabDefinition[] }) {
  const viewer = useViewer();
  const unreadCount = useUnreadCount();
  const [activeTab, setActiveTab] = useState<AdminTabId>(tabs[0]?.id ?? "festivals");

  const findVisibleTab = useCallback((hash: string): AdminTabDefinition | undefined => {
    const id = hash.replace(/^#/, "") as AdminTabId;
    return tabs.find((tab) => tab.id === id);
  }, [tabs]);

  useEffect(() => {
    const syncHash = () => setActiveTab(findVisibleTab(window.location.hash)?.id ?? tabs[0]?.id ?? "festivals");
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [findVisibleTab, tabs]);

  const changeTab = (id: string) => {
    const visible = tabs.find((tab) => tab.id === id);
    if (!visible) return;
    setActiveTab(visible.id);
    window.history.replaceState(null, "", `#${visible.id}`);
  };
  const visibleActive = tabs.some((tab) => tab.id === activeTab) ? activeTab : tabs[0]?.id;

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="eb">Committee console</p>
          <h1 className="serif mt-2 text-3xl font-semibold sm:text-4xl">Admin dashboard</h1>
          <span className="mt-3 inline-flex min-h-8 items-center rounded-full border border-border-strong bg-surface px-3 text-xs font-semibold text-text">
            {getRoleLabel(viewer.role)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="btn bgh inline-flex items-center justify-center" href="/">View site →</Link>
          {isDemo && (
            <span className="inline-flex min-h-10 items-center rounded-full border border-border-strong px-4 text-sm text-gold-text">
              Demo data stays in this browser only.
            </span>
          )}
        </div>
      </header>
      <div className="mt-6">
        <Tabs
          tabs={tabs.map((tab) => ({
            id: tab.id,
            label: tab.label,
            ...(tab.id === "complaints" ? { badge: unreadCount } : {}),
          }))}
          value={visibleActive ?? ""}
          onChange={changeTab}
          label="Admin sections"
          variant="pill"
          wrap
        />
        <FeedbackBar />
        {tabs.map((tab) => (
          <section
            key={tab.id}
            id={`panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
            tabIndex={0}
            hidden={visibleActive !== tab.id}
            className="pt-6"
          >
            {visibleActive === tab.id && tab.content}
          </section>
        ))}
      </div>
    </main>
  );
}

export default function AdminShell({ tabs }: { tabs: readonly AdminTabDefinition[] }) {
  return (
    <AdminFeedbackProvider>
      <AdminDataProvider>
        <ShellContent tabs={tabs} />
      </AdminDataProvider>
    </AdminFeedbackProvider>
  );
}

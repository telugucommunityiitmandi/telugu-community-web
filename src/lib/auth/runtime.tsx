"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConfirmBatchPrompt } from "@/lib/auth/ConfirmBatchPrompt";
import { authClient } from "@/lib/auth/auth-client";
import { getMyViewer } from "@/app/actions/session";
import { guestViewer, ViewerContext } from "@/lib/auth/viewer-context";
import type { Viewer } from "@/lib/types";

export function AuthRuntime({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("tcw:auth-router-refresh", refresh);
    return () => window.removeEventListener("tcw:auth-router-refresh", refresh);
  }, [router]);

  return <AuthenticatedRuntime>{children}</AuthenticatedRuntime>;
}

function isViewer(value: unknown): value is Viewer {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Viewer>;
  return (
    (candidate.id === null || typeof candidate.id === "string")
    && typeof candidate.role === "string"
    && typeof candidate.name === "string"
    && (candidate.email === null || typeof candidate.email === "string")
    && (candidate.year === null || typeof candidate.year === "string")
  );
}

function AuthenticatedRuntime({ children }: { children: ReactNode }) {
  const sessionState = authClient.useSession();
  const sessionKey = sessionState.data?.session.id ?? null;
  const [resolved, setResolved] = useState<{
    sessionKey: string;
    viewer: Viewer;
  } | null>(null);

  useEffect(() => {
    if (!sessionKey) return;
    let active = true;
    void getMyViewer()
      .then((viewer) => {
        if (active) setResolved({ sessionKey, viewer });
      })
      .catch((error: unknown) => {
        console.error("Unable to resolve the signed-in viewer.", error);
      });
    return () => {
      active = false;
    };
  }, [sessionKey]);

  useEffect(() => {
    const handleViewerRefresh = (event: Event) => {
      if (!(event instanceof CustomEvent) || !isViewer(event.detail) || !sessionKey) {
        return;
      }
      setResolved({ sessionKey, viewer: event.detail });
    };
    window.addEventListener("tcw:auth-viewer-refresh", handleViewerRefresh);
    return () => {
      window.removeEventListener("tcw:auth-viewer-refresh", handleViewerRefresh);
    };
  }, [sessionKey]);

  const viewer = sessionKey && resolved?.sessionKey === sessionKey
    ? resolved.viewer
    : guestViewer;

  return (
    <ViewerContext.Provider value={viewer}>
      {children}
      <ConfirmBatchPrompt />
    </ViewerContext.Provider>
  );
}

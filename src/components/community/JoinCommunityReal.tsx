"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  getMyCommunityState,
  joinCommunityAction,
  leaveCommunityAction,
} from "@/app/actions/community";
import { Notice } from "@/components/ui/Notice";
import { signIn, useViewer } from "@/lib/seams/viewer";

export default function JoinCommunityReal() {
  const viewer = useViewer();
  const router = useRouter();
  const [joined, setJoined] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const refreshState = useCallback(async () => {
    if (viewer.role === "guest") return;
    const result = await getMyCommunityState();
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setJoined(result.data.community.joined);
    setError("");
  }, [viewer.role]);

  useEffect(() => {
    if (viewer.role === "guest") return;
    let active = true;
    void getMyCommunityState()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setJoined(result.data.community.joined);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load your community membership.");
      });
    return () => {
      active = false;
    };
  }, [viewer.id, viewer.role]);

  if (viewer.role === "guest") {
    return (
      <button className="btn bp mt-auto w-fit" type="button" onClick={signIn}>
        Sign in to join
      </button>
    );
  }
  if (viewer.role === "advisor") return null;

  return (
    <div className="mt-auto">
      {error && <Notice tone="error">{error}</Notice>}
      <button
        className="btn bp mt-3 w-fit"
        type="button"
        disabled={pending || joined === null}
        onClick={() =>
          startTransition(async () => {
            const result = joined
              ? await leaveCommunityAction()
              : await joinCommunityAction();
            if (!result.ok) {
              setError(result.message);
              return;
            }
            await refreshState();
            router.refresh();
          })
        }
      >
        {joined ? "Leave Community" : "Join Community"}
      </button>
    </div>
  );
}

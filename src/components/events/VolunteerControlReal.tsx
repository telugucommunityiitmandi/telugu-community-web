"use client";

import { useState, useTransition } from "react";
import { volunteerSignupAction, volunteerWithdrawAction } from "@/app/actions/community";
import { Field, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { signIn, useViewer } from "@/lib/seams/viewer";
import type { ActionResult, VolunteerArea } from "@/lib/types";

const areas: { value: VolunteerArea; label: string }[] = [
  { value: "decoration", label: "Decoration" },
  { value: "food", label: "Food" },
  { value: "games", label: "Games" },
  { value: "registration_desk", label: "Registration Desk" },
  { value: "any", label: "Any" },
];

export default function VolunteerControlReal({
  festivalId,
  windowOpen,
  currentArea,
  onChanged,
  loadError,
}: {
  festivalId: string;
  windowOpen: boolean;
  currentArea: VolunteerArea | null;
  onChanged: () => void;
  loadError?: string;
}) {
  const viewer = useViewer();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [selectedArea, setSelectedArea] = useState<{
    festivalId: string;
    area: VolunteerArea;
  } | null>(null);
  const selected = selectedArea?.festivalId === festivalId
    ? selectedArea.area
    : currentArea ?? "any";

  function submit(
    action: () => Promise<ActionResult<unknown>>,
    onSuccess?: () => void,
  ) {
    setError("");
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onSuccess?.();
      onChanged();
    });
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-border py-3 text-sm sm:flex-nowrap">
      <span className="font-semibold">Volunteer</span>
      {viewer.role === "guest" ? (
        <button className="btn bo" type="button" onClick={signIn}>
          Sign in to volunteer
        </button>
      ) : viewer.role === "advisor" ? (
        <span className="text-muted">Student sign-ups only</span>
      ) : (
        <>
          {currentArea && <span className="text-muted">You&apos;re signed up</span>}
          <Field label="Preferred area">
            <Select
              value={selected}
              onChange={(event) => {
                const nextArea = event.target.value as VolunteerArea;
                setSelectedArea({ festivalId, area: nextArea });
              }}
            >
              {areas.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <button
            className="btn bp"
            type="button"
            disabled={pending || !windowOpen}
            onClick={() =>
              submit(() => volunteerSignupAction({ festivalId, area: selected }))
            }
          >
            {currentArea ? "Update" : "Sign up"}
          </button>
          {currentArea && (
            <button
              className="btn bo"
              type="button"
              disabled={pending || !windowOpen}
              onClick={() =>
                submit(
                  () => volunteerWithdrawAction({ festivalId }),
                  () => setSelectedArea(null),
                )
              }
            >
              Withdraw
            </button>
          )}
        </>
      )}
      {loadError && <Notice tone="error">{loadError}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

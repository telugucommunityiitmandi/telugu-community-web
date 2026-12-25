"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateMyProfile } from "@/app/actions/session";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { useMounted } from "@/components/ui/useMounted";
import { isDemo, refreshViewer, useViewer } from "@/lib/seams/viewer";

export function ConfirmBatchPrompt() {
  const viewer = useViewer();
  const router = useRouter();
  const mounted = useMounted();
  const [deferred, setDeferred] = useState(false);
  const [admissionYear, setAdmissionYear] = useState("");
  const [programme, setProgramme] = useState<"ug" | "pg">("ug");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const open = mounted
    && !isDemo
    && viewer.role === "student"
    && viewer.year === null
    && !deferred
    && window.sessionStorage.getItem("tcw-batch-prompt-later") !== "true";

  const later = () => {
    window.sessionStorage.setItem("tcw-batch-prompt-later", "true");
    setDeferred(true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const result = await updateMyProfile({
        admissionYear: Number(admissionYear),
        programme,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      refreshViewer(result.data);
      setDeferred(true);
      router.refresh();
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to update your batch right now.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (isDemo) return null;

  return (
    <Modal open={open} onClose={later} ariaLabel="Confirm your batch">
      <form className="grid gap-5" onSubmit={submit}>
        <div>
          <p className="eb">Student profile</p>
          <h2 className="serif mt-2 text-2xl font-semibold">Confirm your batch</h2>
          <p className="mt-2 text-sm text-muted">
            We could not reliably determine your programme from your institute email.
          </p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Admission year">
          <Input
            type="number"
            min={2000}
            max={2100}
            required
            value={admissionYear}
            onChange={(event) => setAdmissionYear(event.currentTarget.value)}
          />
        </Field>
        <Field label="Programme">
          <Select
            value={programme}
            onChange={(event) => setProgramme(event.currentTarget.value === "pg" ? "pg" : "ug")}
          >
            <option value="ug">UG</option>
            <option value="pg">PG-PhD</option>
          </Select>
        </Field>
        <div className="flex flex-wrap gap-3">
          <button className="btn bp" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save batch"}
          </button>
          <button className="btn bo" type="button" onClick={later}>
            Later
          </button>
        </div>
      </form>
    </Modal>
  );
}

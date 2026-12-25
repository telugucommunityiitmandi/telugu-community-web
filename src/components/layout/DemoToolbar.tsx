"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { isDemo, useViewer } from "@/lib/seams/viewer";
import type { Role, Viewer } from "@/lib/types";
import { switchDemoViewer } from "@/lib/demo/actions";
import { resetDemo, useDemoState } from "@/lib/demo/store";

function roleLabel(role: Role): string {
  switch (role) {
    case "guest":
      return "Guest";
    case "student":
      return "Student";
    case "admin":
      return "Core Team Admin";
    case "advisor":
      return "Faculty Advisor";
  }
}

function guestViewer(): Viewer {
  return { id: null, role: "guest", name: "Guest", email: null, year: null };
}

export default function DemoToolbar() {
  const [open, setOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>("guest");
  const [selectedIdentity, setSelectedIdentity] = useState("");
  const [switchError, setSwitchError] = useState("");
  const state = useDemoState();
  const viewer = useViewer();
  const admins = state.committee.filter((member) => member.role === "admin" && member.active);
  const advisors = state.committee.filter((member) => member.role === "advisor" && member.active);

  const openPicker = useCallback(() => {
    setSelectedRole(viewer.role);
    setSelectedIdentity(viewer.id ?? "");
    setSwitchError("");
    setOpen(true);
  }, [viewer.id, viewer.role]);

  useEffect(() => {
    window.addEventListener("tcw:demo-open", openPicker);
    return () => window.removeEventListener("tcw:demo-open", openPicker);
  }, [openPicker]);

  const chooseRole = (role: Role) => {
    setSelectedRole(role);
    setSwitchError("");
    if (role === "student") setSelectedIdentity(state.demoStudents[0]?.id ?? "");
    else if (role === "admin") setSelectedIdentity(admins[0]?.id ?? "");
    else if (role === "advisor") setSelectedIdentity(advisors[0]?.id ?? "");
    else setSelectedIdentity("");
  };

  const applyRole = () => {
    let nextViewer: Viewer | undefined;
    if (selectedRole === "guest") {
      nextViewer = guestViewer();
    } else if (selectedRole === "student") {
      nextViewer = state.demoStudents.find((student) => student.id === selectedIdentity);
    } else {
      const member = state.committee.find(
        (candidate) =>
          candidate.id === selectedIdentity
          && candidate.role === selectedRole
          && candidate.active,
      );
      if (member) {
        nextViewer = {
          id: member.id,
          role: member.role,
          name: member.name,
          email: member.email,
          year: null,
        };
      }
    }

    if (!nextViewer) {
      setSwitchError("Choose a seeded demo identity.");
      return;
    }
    const result = switchDemoViewer(
      { viewer, now: new Date().toISOString() },
      nextViewer,
    );
    if (!result.ok) {
      setSwitchError(result.message);
      return;
    }
    setOpen(false);
  };

  if (!isDemo) return null;

  return (
    <>
      <div className="fixed bottom-4 left-4 z-40 flex min-h-11 items-center gap-2 rounded-full border border-border bg-bg px-2 py-1 text-xs text-muted shadow-lg sm:bottom-6 sm:left-6">
        <span className="whitespace-nowrap">Prototype · sample data</span>
        <button
          type="button"
          className="min-h-11 rounded-full border border-accent bg-accent px-3 font-semibold text-on-inverse"
          onClick={openPicker}
        >
          Demo
        </button>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} ariaLabel="Demo role picker">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="eb">Demo access</p>
            <h2 className="serif mt-2 text-2xl font-semibold">Choose a role</h2>
          </div>
          <button
            type="button"
            className="min-h-11 border border-border px-3 text-sm"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Demo roles">
          {(["guest", "student", "admin", "advisor"] as const).map((role) => (
            <button
              key={role}
              type="button"
              aria-pressed={selectedRole === role}
              onClick={() => chooseRole(role)}
              className={`min-h-11 border px-2 text-sm font-medium ${
                selectedRole === role
                  ? "border-accent bg-accent text-on-inverse"
                  : "border-border hover:border-accent"
              }`}
            >
              {roleLabel(role)}
            </button>
          ))}
        </div>

        {selectedRole === "student" && (
          <label className="mt-5 block text-sm font-medium">
            Demo student (@students.iitmandi.ac.in)
            <select
              value={selectedIdentity}
              onChange={(event) => setSelectedIdentity(event.target.value)}
              className="mt-2 min-h-11 w-full border border-border-strong bg-bg px-3"
            >
              {state.demoStudents.map((student) => (
                <option key={student.id ?? student.name} value={student.id ?? ""}>
                  {student.name} · {student.year}
                </option>
              ))}
            </select>
          </label>
        )}
        {selectedRole === "admin" && (
          <label className="mt-5 block text-sm font-medium">
            Core Team admin
            <select
              value={selectedIdentity}
              onChange={(event) => setSelectedIdentity(event.target.value)}
              className="mt-2 min-h-11 w-full border border-border-strong bg-bg px-3"
            >
              {admins.map((admin) => (
                <option key={admin.id} value={admin.id}>{admin.name}</option>
              ))}
            </select>
          </label>
        )}
        {selectedRole === "advisor" && (
          <p className="mt-5 text-sm text-muted">
            {advisors[0]?.name ?? "Faculty Advisor"}
          </p>
        )}
        {switchError && <p role="alert" className="mt-4 text-sm text-accent">{switchError}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              resetDemo();
              setOpen(false);
            }}
            className="btn bgh px-2"
          >
            Reset demo data
          </button>
          <button type="button" onClick={applyRole} className="btn bp">
            {selectedRole === "guest" ? "Continue as Guest" : "Sign in"}
          </button>
        </div>
      </Modal>
    </>
  );
}

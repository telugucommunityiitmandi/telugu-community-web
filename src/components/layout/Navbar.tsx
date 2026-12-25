"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { navigation, site } from "@/config/site";
import { switchDemoViewer } from "@/lib/demo/actions";
import { countUnreadComplaintsFor } from "@/lib/demo/visibility";
import { resetDemo, useDemoState } from "@/lib/demo/store";
import { useViewer } from "@/lib/demo/viewer";
import type { Role, Viewer } from "@/lib/types";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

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

export default function Navbar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>("guest");
  const [selectedIdentity, setSelectedIdentity] = useState("");
  const [switchError, setSwitchError] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const signInRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const state = useDemoState();
  const viewer = useViewer();
  const privileged = viewer.role === "admin" || viewer.role === "advisor";
  const unreadCount = privileged ? countUnreadComplaintsFor(viewer) : 0;
  const admins = state.committee.filter((member) => member.role === "admin" && member.active);
  const advisors = state.committee.filter((member) => member.role === "advisor" && member.active);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
        setRoleSwitcherOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (roleSwitcherOpen) {
      dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    } else {
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [roleSwitcherOpen]);

  const closeMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  const openRoleSwitcher = (trigger?: HTMLElement) => {
    returnFocusRef.current = trigger ?? signInRef.current;
    setSelectedRole(viewer.role);
    setSelectedIdentity(viewer.id ?? "");
    setSwitchError("");
    setRoleSwitcherOpen(true);
  };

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
    setRoleSwitcherOpen(false);
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const adminLink = (
    <Link
      href="/admin"
      onClick={closeMenus}
      className="relative flex min-h-11 items-center gap-2 px-4 py-3 text-sm font-medium no-underline transition-colors hover:text-[var(--ac)]"
    >
      Admin
      {unreadCount > 0 && (
        <span
          aria-label={`${unreadCount} unread complaints`}
          className="inline-flex min-w-5 items-center justify-center bg-[var(--ac)] px-1.5 py-0.5 text-xs font-semibold text-white"
        >
          {unreadCount}
        </span>
      )}
    </Link>
  );

  return (
    <header className="navbar sticky top-0 z-50 border-b border-[var(--bd)] bg-[color:var(--bg)]/90 backdrop-blur-md">
      {demoMode && (
        <div className="border-b border-[var(--bd)] bg-[var(--sf)]">
          <div className="mx-auto max-w-7xl px-5 py-1 text-[0.68rem] font-medium tracking-wide text-[var(--mu)] sm:px-8">
            Prototype · sample data
          </div>
        </div>
      )}
      <nav
        ref={navRef}
        aria-label="Main navigation"
        className="relative mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8"
      >
        <Link href="/" className="flex items-center gap-3 no-underline" onClick={closeMenus}>
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-[var(--ac)] text-[#FAF6F0]"
          >
            <span className="size-4 rotate-45 border-2 border-current" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="serif text-lg font-semibold">{site.name}</span>
            <span className="cm mt-1 text-[0.68rem] tracking-[0.16em] uppercase">{site.subtitle}</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navigation.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                className="px-4 py-3 text-sm font-medium no-underline transition-colors hover:text-[var(--ac)]"
              >
                {item.label}
              </Link>
            ) : (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => setOpenMenu(item.label)}
                onMouseLeave={() => setOpenMenu((current) => (current === item.label ? null : current))}
              >
                <button
                  type="button"
                  aria-expanded={openMenu === item.label}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu((current) => (current === item.label ? null : item.label))}
                  className="flex items-center gap-1 px-4 py-3 text-sm font-medium transition-colors hover:text-[var(--ac)]"
                >
                  {item.label}
                  <ChevronDown
                    aria-hidden="true"
                    size={15}
                    className={`transition-transform ${openMenu === item.label ? "rotate-180" : ""}`}
                  />
                </button>
                {openMenu === item.label && (
                  <div data-lenis-prevent className="dd absolute left-0 top-full min-w-52 border border-[var(--bd)] bg-[var(--bg)] p-2 shadow-lg">
                    {item.children?.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeMenus}
                        className="block px-3 py-2.5 text-sm no-underline transition-colors hover:bg-[var(--sf)] hover:text-[var(--ac)]"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
          {demoMode && privileged && adminLink}
          {demoMode && (
            <div className="ml-2 flex items-center gap-2 border-l border-[var(--bd)] pl-4">
              {viewer.role === "guest" ? (
                <button
                  ref={signInRef}
                  type="button"
                  onClick={(event) => openRoleSwitcher(event.currentTarget)}
                  className="min-h-11 border border-[var(--ac)] px-3 text-sm font-semibold text-[var(--ac)] transition-colors hover:bg-[var(--ac)] hover:text-white"
                >
                  Sign In (@iitmandi)
                </button>
              ) : (
                <>
                  <button
                    ref={signInRef}
                    type="button"
                    onClick={(event) => openRoleSwitcher(event.currentTarget)}
                    className="flex min-h-11 items-center gap-2 px-2 text-sm font-medium"
                    aria-label="Open demo role switcher"
                  >
                    {viewer.name}
                    <span className="border border-[var(--bd)] px-2 py-1 text-xs text-[var(--mu)]">
                      {roleLabel(viewer.role)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDemoViewer({ viewer, now: new Date().toISOString() }, guestViewer())}
                    className="min-h-11 px-2 text-sm text-[var(--mu)] underline underline-offset-4 hover:text-[var(--ac)]"
                  >
                    Sign out
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="flex size-11 items-center justify-center border border-[var(--bd)] md:hidden"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        {mobileOpen && (
          <div
            id="mobile-navigation"
            data-lenis-prevent
            className="dd absolute inset-x-0 top-full max-h-[calc(100vh-76px)] overflow-y-auto border-b border-[var(--bd)] bg-[var(--bg)] px-5 py-4 shadow-lg md:hidden"
          >
            {navigation.map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={closeMenus}
                  className="block border-b border-[var(--bd)] py-3 font-medium no-underline"
                >
                  {item.label}
                </Link>
              ) : (
                <section key={item.label} className="border-b border-[var(--bd)] py-3">
                  <h2 className="mb-1 text-sm font-semibold">{item.label}</h2>
                  <div className="ml-1 border-l-2 border-[var(--gd)]">
                    {item.children?.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeMenus}
                        className="block py-2 pl-4 text-sm no-underline text-[var(--mu)] hover:text-[var(--ac)]"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </section>
              ),
            )}
            {demoMode && privileged && <div className="border-b border-[var(--bd)]">{adminLink}</div>}
            {demoMode && (
              <div className="flex flex-wrap items-center gap-2 pt-4">
                {viewer.role === "guest" ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      const trigger = navRef.current?.querySelector<HTMLButtonElement>(
                        '[aria-controls="mobile-navigation"]',
                      ) ?? event.currentTarget;
                      closeMenus();
                      openRoleSwitcher(trigger);
                    }}
                    className="min-h-11 border border-[var(--ac)] px-3 text-sm font-semibold text-[var(--ac)]"
                  >
                    Sign In (@iitmandi)
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(event) => {
                        const trigger = navRef.current?.querySelector<HTMLButtonElement>(
                          '[aria-controls="mobile-navigation"]',
                        ) ?? event.currentTarget;
                        closeMenus();
                        openRoleSwitcher(trigger);
                      }}
                      className="min-h-11 px-2 text-sm font-semibold"
                    >
                      {viewer.name}
                      <span className="border border-[var(--bd)] px-2 py-1 text-xs text-[var(--mu)]">
                        {roleLabel(viewer.role)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchDemoViewer({ viewer, now: new Date().toISOString() }, guestViewer())}
                      className="min-h-11 px-2 text-sm text-[var(--mu)] underline underline-offset-4"
                    >
                      Sign out
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </nav>

      {roleSwitcherOpen && demoMode && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setRoleSwitcherOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-switcher-title"
            data-lenis-prevent
            onKeyDown={handleDialogKeyDown}
            className="w-full max-w-lg border border-[var(--bd)] bg-[var(--bg)] p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="eb">Demo access</p>
                <h2 id="role-switcher-title" className="serif mt-2 text-2xl font-semibold">
                  Choose a role
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRoleSwitcherOpen(false)}
                className="flex size-11 items-center justify-center border border-[var(--bd)]"
                aria-label="Close role switcher"
              >
                <X size={19} />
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
                      ? "border-[var(--ac)] bg-[var(--ac)] text-white"
                      : "border-[var(--bd)] hover:border-[var(--ac)]"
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
                  className="mt-2 min-h-11 w-full border border-[var(--bd)] bg-[var(--bg)] px-3"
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
                  className="mt-2 min-h-11 w-full border border-[var(--bd)] bg-[var(--bg)] px-3"
                >
                  {admins.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {selectedRole === "advisor" && (
              <p className="mt-5 text-sm text-[var(--mu)]">
                {advisors[0]?.name ?? "Faculty Advisor"}
              </p>
            )}
            {switchError && (
              <p role="alert" className="mt-4 text-sm text-[var(--ac)]">
                {switchError}
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  setRoleSwitcherOpen(false);
                }}
                className="min-h-11 px-2 text-sm text-[var(--mu)] underline underline-offset-4 hover:text-[var(--ac)]"
              >
                Reset demo data
              </button>
              <button
                type="button"
                onClick={applyRole}
                className="min-h-11 border border-[var(--ac)] bg-[var(--ac)] px-5 font-semibold text-white"
              >
                {selectedRole === "guest" ? "Continue as Guest" : "Sign in"}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

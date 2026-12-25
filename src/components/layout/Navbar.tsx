"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { navigation, site } from "@/config/site";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { MobileNav } from "@/components/layout/MobileNav";
import { Te } from "@/components/ui/Te";
import { signIn, signOut, useUnreadCount, useViewer } from "@/lib/seams/viewer";

export default function Navbar() {
  const pathname = usePathname();
  const [menuState, setMenuState] = useState<{ menu: string | null; pathname: string }>({
    menu: null,
    pathname,
  });
  const [mobileState, setMobileState] = useState<{ open: boolean; pathname: string }>({
    open: false,
    pathname,
  });
  const dropdownRefs = useRef(new Map<string, HTMLButtonElement>());
  const dropdownContainerRefs = useRef(new Map<string, HTMLDivElement>());
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const signInButtonRef = useRef<HTMLButtonElement>(null);
  const viewer = useViewer();
  const unreadCount = useUnreadCount();
  const items = navigation;
  if (menuState.pathname !== pathname) {
    setMenuState({ menu: null, pathname });
  }
  if (mobileState.pathname !== pathname) {
    setMobileState({ open: false, pathname });
  }
  const openMenu = menuState.pathname === pathname ? menuState.menu : null;
  const mobileOpen = mobileState.pathname === pathname && mobileState.open;
  const isSignedIn = viewer.role !== "guest";

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      const activeContainer = dropdownContainerRefs.current.get(openMenu);
      if (event.target instanceof Node && !activeContainer?.contains(event.target)) {
        setMenuState({ menu: null, pathname });
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuState({ menu: null, pathname });
        dropdownRefs.current.get(openMenu)?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu, pathname]);

  const closeMenu = useCallback(() => setMenuState({ menu: null, pathname }), [pathname]);
  const closeMobile = useCallback(
    () => setMobileState({ open: false, pathname }),
    [pathname],
  );
  const closeMenus = useCallback(() => {
    closeMenu();
    closeMobile();
  }, [closeMenu, closeMobile]);

  const startSignIn = () => {
    closeMobile();
    mobileTriggerRef.current?.focus();
    signIn();
  };
  const signOutAndFocus = () => {
    signOut();
    window.requestAnimationFrame(() => signInButtonRef.current?.focus());
  };

  return (
    <header className="navbar sticky top-0 z-50 border-b border-border bg-bg/90 backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8"
      >
        <Link href="/" className="flex items-center gap-3 no-underline" onClick={closeMenus}>
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-accent text-on-inverse"
          >
            <span className="size-4 rotate-45 border-2 border-current" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="serif text-lg font-semibold">{site.name}</span>
            <Te className="text-sm">{site.nameTe}</Te>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            if (item.href) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={closeMenus}
                  className="flex min-h-11 items-center px-4 text-sm font-medium no-underline transition-colors hover:text-accent"
                >
                  {item.label}
                </Link>
              );
            }

            const menuId = `nav-${item.label.toLowerCase().replace(/\s+/g, "-")}-menu`;
            const expanded = openMenu === item.label;
            return (
              <div
                key={item.label}
                ref={(element) => {
                  if (element) dropdownContainerRefs.current.set(item.label, element);
                  else dropdownContainerRefs.current.delete(item.label);
                }}
                className="relative"
              >
                <button
                  ref={(element) => {
                    if (element) dropdownRefs.current.set(item.label, element);
                    else dropdownRefs.current.delete(item.label);
                  }}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={menuId}
                  onClick={() => setMenuState((current) => ({
                    menu: current.pathname === pathname && current.menu === item.label
                      ? null
                      : item.label,
                    pathname,
                  }))}
                  className="flex min-h-11 items-center gap-1 px-4 text-sm font-medium transition-colors hover:text-accent"
                >
                  {item.label}
                  <ChevronDown
                    aria-hidden="true"
                    size={15}
                    className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  id={menuId}
                  hidden={!expanded}
                  className="dd absolute left-0 top-full z-50 min-w-52 border border-border bg-bg p-2 shadow-lg"
                >
                  {item.children?.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeMenu}
                      className="flex min-h-11 items-center px-3 text-sm no-underline transition-colors hover:bg-surface hover:text-accent"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
          {isSignedIn ? (
            <div className="ml-2 border-l border-border pl-4">
              <AccountMenu viewer={viewer} unreadCount={unreadCount} onSignOut={signOutAndFocus} />
            </div>
          ) : (
            <button ref={signInButtonRef} type="button" className="btn bgh ml-2" onClick={signIn}>
              Sign in
            </button>
          )}
        </div>

        <button
          ref={mobileTriggerRef}
          type="button"
          className="flex size-11 items-center justify-center border border-border md:hidden"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileState({ open: !mobileOpen, pathname })}
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <MobileNav
          open={mobileOpen}
          onClose={closeMobile}
          onSignIn={startSignIn}
          onSignOut={signOut}
          viewer={viewer}
          unreadCount={unreadCount}
          triggerRef={mobileTriggerRef}
        />
      </nav>
    </header>
  );
}

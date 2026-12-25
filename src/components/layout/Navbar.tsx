"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { navigation, site } from "@/config/site";

export default function Navbar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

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
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  return (
    <header className="navbar sticky top-0 z-50 border-b border-[var(--bd)] bg-[color:var(--bg)]/90 backdrop-blur-md">
      <nav
        ref={navRef}
        aria-label="Main navigation"
        className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8"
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
                  <div className="dd absolute left-0 top-full min-w-52 border border-[var(--bd)] bg-[var(--bg)] p-2 shadow-lg">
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
          </div>
        )}
      </nav>
    </header>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { navItems } from "@/lib/content";

export default function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-primary-dark/20 bg-primary text-white shadow-sm">
      <a href="#main" className="skip-link">Skip to main content</a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <div aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-accent text-primary font-bold">
            LC
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold sm:text-base">Lords Care Junior School</div>
            <div className="text-[11px] text-accent-light sm:text-xs">We Trust God For Success</div>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-3 text-[13px]">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="rounded px-1 py-1 hover:text-accent-light focus-visible:text-accent-light">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
          className="rounded p-2 xl:hidden focus-visible:outline-accent-light"
        >
          <span aria-hidden="true" className="block h-0.5 w-6 bg-white" />
          <span aria-hidden="true" className="mt-1.5 block h-0.5 w-6 bg-white" />
          <span aria-hidden="true" className="mt-1.5 block h-0.5 w-6 bg-white" />
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-primary-dark/30 bg-primary-dark xl:hidden">
          <nav aria-label="Mobile primary" className="mx-auto max-w-7xl px-4 py-3">
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded px-3 py-3 text-sm hover:bg-primary focus-visible:bg-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
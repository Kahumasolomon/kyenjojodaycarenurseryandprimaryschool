"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/content";
import type { PublicSettings } from "@/lib/settings";
import SessionActivityMonitor from "@/components/SessionActivityMonitor";

type SessionUser = {
  name: string;
  role: "ADMIN" | "TEACHER" | "PARENT" | "LEARNER" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN";
  portalPath: string;
};

const roleNavItems: Record<SessionUser["role"], { label: string; href: string }[]> = {
  ADMIN: [
    { label: "Messages", href: "/messages" },
    { label: "Admin Portal", href: "/admin" },
  ],
  TEACHER: [
    { label: "Messages", href: "/messages" },
    { label: "Teacher Portal", href: "/teacher" },
    { label: "Homework", href: "/teacher/homework" },
    { label: "Learning materials", href: "/teacher/materials" },
  ],
  PARENT: [
    { label: "Messages", href: "/messages" },
    { label: "My children", href: "/parent" },
    { label: "Progression", href: "/parent/progressions" },
    { label: "Change password", href: "/parent/change-password" },
  ],
  BURSAR: [
    { label: "Messages", href: "/messages" },
    { label: "Finance Portal", href: "/bursar" },
  ],
  OTHER_STAFF: [{ label: "Messages", href: "/messages" }],
  SUB_ADMIN: [{ label: "Messages", href: "/messages" }],
  GATEKEEPER: [{ label: "Gatekeeper Portal", href: "/gatekeeper" }],
  LEARNER: [{ label: "Learner Portal", href: "/learner" }],
};

export default function Header({ settings }: { settings: PublicSettings }) {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const visibleNavItems = sessionUser ? roleNavItems[sessionUser.role] : navItems;

  useEffect(() => {
    if (!open || window.matchMedia("(min-width: 1024px)").matches) return;
    const getFocusable = () => Array.from(mobileNavRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])
      .filter((element) => element.offsetParent !== null);
    getFocusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !mobileNavRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !mobileNavRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    let active = true;
    fetch("/api/session-status", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active) setSessionUser(data?.user || null);
      })
      .catch(() => {
        if (active) setSessionUser(null);
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });
    return () => { active = false; };
  }, [pathname]);

  // Messaging has its own compact, role-aware mobile shell and sign-out menu.
  if (pathname?.startsWith("/messages")) return <SessionActivityMonitor enabled={!!sessionUser} loginPath={sessionUser?.role === "ADMIN" ? "/admin/login" : "/login"} />;

  // The Gatekeeper page owns its own compact school header and sign-out control.
  // Hide the public-site header there to prevent duplicate school branding and logout controls.
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/bursar") || pathname?.startsWith("/teacher") || pathname?.startsWith("/gatekeeper")) return <SessionActivityMonitor enabled={!!sessionUser} loginPath={sessionUser?.role === "ADMIN" ? "/admin/login" : "/login"} />;

  const portalLabel = sessionUser?.role === "TEACHER" ? "Teacher Portal" :
    sessionUser?.role === "ADMIN" ? "Admin Portal" :
    sessionUser?.role === "BURSAR" ? "Bursar Portal" :
    sessionUser?.role === "GATEKEEPER" ? "Gatekeeper Portal" :
    sessionUser?.role === "OTHER_STAFF" || sessionUser?.role === "SUB_ADMIN" ? "Messages" :
    sessionUser?.role === "LEARNER" ? "Learner Portal" : "Parent Portal";

  return (
    <>
    <SessionActivityMonitor enabled={!!sessionUser} loginPath={sessionUser?.role === "ADMIN" ? "/admin/login" : "/login"} />
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3" onClick={() => setOpen(false)}>
          <img src={settings.logo_path || "/logo.png"} alt="School Logo" className="h-9 w-auto shrink-0 object-contain sm:h-12" />
          <span className="min-w-0 leading-tight">
            <span className="block max-w-[190px] truncate text-xs font-bold text-primary sm:max-w-none sm:text-lg">{settings.school_name}</span>
            <span className="mt-0.5 block truncate text-[8px] font-semibold uppercase tracking-wider text-accent sm:text-[10px]">{settings.motto}</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href + "/"));
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                className={"text-sm font-semibold transition-colors hover:text-accent " + (active ? "text-accent underline decoration-2 underline-offset-8" : "text-gray-700")}>
                {item.label}
              </Link>
            );
          })}
          {!sessionUser && <Link href="/policies" aria-current={pathname?.startsWith("/policies") ? "page" : undefined}
            className={"text-sm font-semibold transition-colors hover:text-accent " + (pathname?.startsWith("/policies") ? "text-accent underline decoration-2 underline-offset-8" : "text-gray-700")}>
            Policies
          </Link>}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {sessionUser && (
            <Link href={sessionUser.portalPath} className="inline-flex min-h-11 items-center justify-center rounded-lg px-2 py-2 text-xs font-semibold text-primary hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:px-3">
              <span className="sm:hidden">Portal</span>
              <span className="hidden sm:inline">{portalLabel}</span>
            </Link>
          )}
          {sessionUser ? (
            <form action="/api/logout" method="post">
              <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 sm:px-4 sm:text-sm">Logout</button>
            </form>
          ) : (
            <Link href="/login" className="inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-accent-dark sm:px-5 sm:text-sm">
              {sessionChecked ? "Portal Login" : "Portal"}
            </Link>
          )}

          <button ref={menuButtonRef} type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="public-mobile-navigation" onClick={() => setOpen((value) => !value)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-primary hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:hidden">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute w-full border-t border-gray-100 bg-white shadow-lg lg:hidden">
          <nav ref={mobileNavRef} id="public-mobile-navigation" aria-label="Mobile primary" className="space-y-1 px-3 py-3">
            {visibleNavItems.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href + "/"));
              return (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                  className={"block min-h-11 rounded-lg px-4 py-3 text-sm font-semibold hover:bg-gray-50 " + (active ? "bg-blue-50 text-primary" : "text-gray-800 hover:text-accent")}>
                  {item.label}
                </Link>
              );
            })}
            {!sessionUser && <Link href="/policies" onClick={() => setOpen(false)} aria-current={pathname?.startsWith("/policies") ? "page" : undefined}
              className={"block min-h-11 rounded-lg px-4 py-3 text-sm font-semibold hover:bg-gray-50 " + (pathname?.startsWith("/policies") ? "bg-blue-50 text-primary" : "text-gray-800 hover:text-accent")}>
              Policies & Protection
            </Link>}
            {sessionUser && (
              <Link href={sessionUser.portalPath} onClick={() => setOpen(false)} className="block min-h-11 rounded-lg px-4 py-3 text-sm font-semibold text-primary hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{portalLabel}</Link>
            )}
          </nav>
        </div>
      )}
    </header>
    </>
  );
}

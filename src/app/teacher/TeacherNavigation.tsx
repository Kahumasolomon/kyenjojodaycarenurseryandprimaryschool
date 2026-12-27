"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { school } from "@/lib/content";

const groups = [
  { title: "Overview", links: [
    { href: "/messages", label: "Messages" },
    { href: "/teacher", label: "Dashboard" },
  ]},
  { title: "My teaching", links: [
    { href: "/teacher/learners", label: "My classes & subjects" },
    { href: "/teacher/subject-attendance", label: "Take attendance" },
    { href: "/teacher/attendance-reports", label: "Attendance reports" },
    { href: "/teacher/marks", label: "Enter grades" },
    { href: "/teacher/marks/approvals", label: "Mark approvals" },
    { href: "/teacher/report-cards", label: "Class report cards" },
  ]},
  { title: "Learning support", links: [
    { href: "/teacher/homework", label: "Homework" },
    { href: "/teacher/materials", label: "Learning materials" },
  ]},
  { title: "Class leadership", links: [
    { href: "/teacher/progressions", label: "Learner progression" },
  ]},
];

function NavigationLinks({ onNavigate, canAccessProgressions }: { onNavigate?: () => void; canAccessProgressions: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Teacher navigation" className="space-y-3">
      {groups.map((group) => {
        const links = group.links.filter((link) => link.href !== "/teacher/progressions" || canAccessProgressions);
        if (!links.length) return null;
        const active = links.some((link) => pathname === link.href || (link.href !== "/teacher" && pathname.startsWith(link.href + "/")));
        return (
          <details key={group.title} open={active} className="group rounded-xl">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 [&::-webkit-details-marker]:hidden">
              {group.title}
              <span aria-hidden="true" className="text-base transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <div className="mt-1 space-y-1 pb-2">
              {links.map((link) => {
                const selected = pathname === link.href || (link.href !== "/teacher" && pathname.startsWith(link.href + "/"));
                return <Link key={link.href} href={link.href} onClick={onNavigate} aria-current={selected ? "page" : undefined}
                  className={`flex min-h-10 items-center rounded-xl border-l-[3px] px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${selected ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
                  {link.label}
                </Link>;
              })}
            </div>
          </details>
        );
      })}
    </nav>
  );
}

export default function TeacherNavigation({ canAccessProgressions }: { canAccessProgressions: boolean }) {
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => setPortalReady(true), []);

  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const previousBody = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
    };
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    Object.assign(document.body.style, {
      position: "fixed", top: `-${scrollY}px`, left: "0", right: "0", width: "100%", overflow: "hidden",
    });
    const panel = menuPanelRef.current;
    const focusable = () =>
      panel?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      ) ?? [];
    focusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(focusable()).filter((item) => item.getClientRects().length > 0);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      Object.assign(document.body.style, previousBody);
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.scrollTo(0, scrollY);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  const closeMenu = () => {
    setOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <>
      <button ref={menuButtonRef} type="button" onClick={() => setOpen(true)} aria-label="Open teacher menu" aria-expanded={open} aria-controls="teacher-mobile-menu"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 lg:hidden">
        <span aria-hidden="true" className="text-xl">☰</span>
      </button>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto border-r border-slate-200 bg-white px-4 pb-6 pt-5 lg:block" style={{ top: "72px", height: "calc(100dvh - 72px)" }}>
        <NavigationLinks canAccessProgressions={canAccessProgressions} />
      </aside>
      {open && portalReady && createPortal(
        <div className="fixed inset-0 z-[100] isolate lg:hidden" role="presentation">
          <button type="button" aria-label="Close teacher menu" onClick={closeMenu} className="absolute inset-0 z-0 touch-manipulation bg-slate-950/40" />
          <aside ref={menuPanelRef} id="teacher-mobile-menu" role="dialog" aria-modal="true" aria-label="Teacher menu" className="absolute inset-y-0 left-0 z-10 flex w-[min(18rem,86vw)] flex-col overscroll-contain touch-pan-y overflow-y-auto bg-white px-4 py-5 shadow-2xl" style={{ WebkitOverflowScrolling: "touch" }}>
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="min-w-0"><p className="font-bold text-slate-900">Teacher workspace</p><p className="text-xs text-slate-500">Choose a section</p><p className="mt-1 text-[10px] leading-4 text-indigo-700">{school.motto}</p></div>
              <button type="button" onClick={closeMenu} aria-label="Close menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">×</button>
            </div>
            <NavigationLinks onNavigate={closeMenu} canAccessProgressions={canAccessProgressions} />
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { school } from "@/lib/content";

type Role = "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN";

const roleLinks: Record<Role, { label: string; href: string }[]> = {
  ADMIN: [
    { label: "Dashboard", href: "/admin" },
    { label: "Learners", href: "/admin/learners" },
    { label: "Gate scanner", href: "/admin/gate" },
    { label: "Teachers", href: "/admin/teachers" },
    { label: "Parents", href: "/admin/parents" },
    { label: "Users & security", href: "/admin/users" },
    { label: "Audit log", href: "/admin/audit" },
    { label: "Conversation oversight", href: "/messages/oversight" },
    { label: "Central School Upload", href: "/admin/documents" },
    { label: "Attendance reports", href: "/admin/attendance-reports" },
    { label: "Exams & grades", href: "/admin/exams" },
    { label: "Finance", href: "/admin/finance" },
    { label: "Reports", href: "/reports" },
    { label: "School settings", href: "/admin/settings" },
  ],
  TEACHER: [
    { label: "Teacher workspace", href: "/teacher" },
    { label: "My classes & subjects", href: "/teacher/learners" },
    { label: "Take attendance", href: "/teacher/subject-attendance" },
    { label: "Attendance reports", href: "/teacher/attendance-reports" },
    { label: "Enter grades", href: "/teacher/marks" },
    { label: "Mark approvals", href: "/teacher/marks/approvals" },
    { label: "Learner progression", href: "/teacher/progressions" },
    { label: "Homework", href: "/teacher/homework" },
    { label: "Central School Upload & learning materials", href: "/teacher/materials" },
    { label: "Report cards", href: "/teacher/report-cards" },
    { label: "Conversation oversight", href: "/messages/oversight" },
  ],
  PARENT: [
    { label: "My children", href: "/parent" },
    { label: "Progression", href: "/parent/progressions" },
  ],
  BURSAR: [
    { label: "Finance workspace", href: "/bursar" },
  ],
  OTHER_STAFF: [],
  SUB_ADMIN: [],
  GATEKEEPER: [],
};

const roleNames: Record<Role, string> = {
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  PARENT: "Parent",
  BURSAR: "Bursar",
  GATEKEEPER: "Gatekeeper",
  OTHER_STAFF: "Other staff",
  SUB_ADMIN: "Sub-Admin",
};

export default function MessagesNavigation({ role, canAccessProgressions = false, canOversee = false }: { role: Role; canAccessProgressions?: boolean; canOversee?: boolean }) {
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const links = [{ label: "Profile settings", href: "/account/profile" }, ...roleLinks[role]].filter((item) => item.href !== "/teacher/progressions" || canAccessProgressions).filter((item) => item.href !== "/messages/oversight" || canOversee);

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
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      Object.assign(document.body.style, previousBody);
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.scrollTo(0, scrollY);
      document.removeEventListener("keydown", keydown);
    };
  }, [open]);

  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-label="Open school menu" aria-expanded={open} aria-controls="school-mobile-navigation"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1E40AF] transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      {open && portalReady && createPortal(
        <div className="fixed inset-0 z-[100] isolate" role="presentation">
          <button type="button" aria-label="Close school menu" onClick={() => setOpen(false)} className="absolute inset-0 z-0 touch-manipulation bg-slate-950/40"/>
          <aside ref={panel} id="school-mobile-navigation" role="dialog" aria-modal="true" aria-label="School navigation" className="absolute inset-y-0 left-0 z-10 flex w-[min(19rem,88vw)] flex-col overscroll-contain touch-pan-y overflow-y-auto bg-white px-5 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-2xl" style={{ WebkitOverflowScrolling: "touch" }}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex min-w-0 items-center gap-3">
                <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 object-contain"/>
                <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{school.name}</p><p className="text-xs text-slate-500">{roleNames[role]} workspace</p></div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl text-slate-500 hover:bg-slate-100">×</button>
            </div>
            <Link href="/messages" onClick={() => setOpen(false)} className="mt-5 flex min-h-12 items-center gap-3 rounded-xl bg-blue-50 px-3 text-sm font-semibold text-[#1E40AF]">
              <span aria-hidden="true">✉</span> Communication
            </Link>
            {links.length > 0 ? <nav aria-label="Your school modules" className="mt-5 space-y-1">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Your modules</p>
              {links.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#1E40AF]">{item.label}</Link>)}
            </nav> : <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">Communication is the available workspace for this account.</p>}
            <div className="mt-auto border-t border-slate-100 pt-4"><p className="mb-3 text-[11px] text-slate-400">{school.motto}</p><form action="/api/logout" method="post"><button type="submit" className="flex min-h-11 w-full items-center rounded-xl px-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50">Sign out</button></form></div>
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}

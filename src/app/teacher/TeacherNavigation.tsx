"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/teacher", label: "Dashboard" },
  { href: "/teacher/learners", label: "My classes & subjects" },
  { href: "/teacher/subject-attendance", label: "Subject attendance" },
  { href: "/teacher/attendance-reports", label: "Attendance reports" },
  { href: "/teacher/marks", label: "Enter grades" },
  { href: "/teacher/progressions", label: "Learner progression" },
  { href: "/teacher/marks/approvals", label: "Mark approvals" },
  { href: "/teacher/report-cards", label: "Class report cards" },
  { href: "/teacher/homework", label: "Homework" },
  { href: "/teacher/materials", label: "Learning materials" },
  { href: "/teacher/messages", label: "Communication Centre" },
];

function NavigationLinks({ onNavigate, canAccessProgressions }: { onNavigate?: () => void; canAccessProgressions: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Teacher navigation" className="flex w-full flex-col gap-1">
      {links.filter((link) => link.href !== "/teacher/progressions" || canAccessProgressions).map((link) => {
        const active = pathname === link.href ||
          (link.href !== "/teacher" && pathname.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 w-full shrink-0 items-center rounded-xl px-4 py-3 text-sm font-semibold leading-5 transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function TeacherNavigation({ canAccessProgressions }: { canAccessProgressions: boolean }) {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeMenu = () => {
    setOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open teacher menu"
        aria-expanded={open}
        aria-controls="teacher-mobile-menu"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 lg:hidden"
      >
        <span aria-hidden="true" className="text-2xl leading-none">☰</span>
      </button>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-x-hidden overflow-y-auto border-r border-slate-200 bg-white px-4 pb-6 pt-5 lg:block" style={{ top: "72px", height: "calc(100dvh - 72px)" }}>
        <p className="mb-4 px-4 text-xs font-bold uppercase tracking-wider text-slate-400">Workspace</p>
        <NavigationLinks canAccessProgressions={canAccessProgressions} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close teacher menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-slate-950/40"
          />
          <aside
            id="teacher-mobile-menu"
            aria-label="Teacher menu"
            className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col overflow-y-auto bg-white px-4 py-5 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-bold text-slate-900">Teacher menu</p>
                <p className="text-xs text-slate-500">Choose a section</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                ×
              </button>
            </div>
            <NavigationLinks onNavigate={closeMenu} canAccessProgressions={canAccessProgressions} />
          </aside>
        </div>
      )}
    </>
  );
}

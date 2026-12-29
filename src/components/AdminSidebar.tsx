"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import type { PublicSettings } from "@/lib/settings";

const menuGroups = [
  { title: "Overview", items: [
    { name: "Messages", href: "/messages" },
    { name: "Dashboard", href: "/admin" },
    { name: "Gate scanner", href: "/admin/gate" },
  ]},
  { title: "School & academics", items: [
    { name: "Learners", href: "/admin/learners" },
    { name: "Class streams", href: "/admin/streams" },
    { name: "Teachers", href: "/admin/teachers" },
    { name: "Class subjects", href: "/admin/subjects" },
    { name: "Exams & grades", href: "/admin/exams" },
    { name: "Learner progression", href: "/admin/progressions" },
    { name: "Promotion records", href: "/admin/promotions" },
    { name: "Timetable", href: "/admin/timetable" },
    { name: "Attendance reports", href: "/admin/attendance-reports" },
    { name: "Grading scales", href: "/admin/grading" },
    { name: "Academic years & terms", href: "/admin/settings/academic-years" },
  ]},
  { title: "People & finance", items: [
    { name: "Parents", href: "/admin/parents" },
    { name: "Staff profiles", href: "/admin/staff" },
    { name: "Finance", href: "/admin/finance" },
    { name: "Fee schedules", href: "/admin/finance/schedules" },
    { name: "Finance settings", href: "/admin/finance/settings" },
    { name: "Collectors", href: "/admin/collectors" },
    { name: "Users & security", href: "/admin/users" },
  ]},
  { title: "School operations", items: [
    { name: "Reports", href: "/reports" },
    { name: "Documents", href: "/admin/documents" },
    { name: "PTA & prefects", href: "/admin/community" },
    { name: "Website content", href: "/admin/news" },
    { name: "Photo gallery", href: "/admin/gallery" },
    { name: "Audit log", href: "/admin/audit" },
    { name: "School settings", href: "/admin/settings" },
  ]},
];

export default function AdminSidebar({ isOpen, setIsOpen, triggerRef, settings }: { isOpen: boolean; setIsOpen: (value: boolean) => void; triggerRef: React.RefObject<HTMLButtonElement | null>; settings: PublicSettings }) {
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLElement>(null);

  const closeMenu = useCallback((restoreFocus = true) => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, [setIsOpen, triggerRef]);

  useEffect(() => {
    if (!isOpen || window.matchMedia("(min-width: 1024px)").matches) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const sidebar = sidebarRef.current;
    const getFocusable = () => Array.from(sidebar?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
    ) ?? []).filter((element) => element.offsetParent !== null);
    getFocusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        sidebar?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !sidebar?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !sidebar?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  const isGroupActive = (items: { href: string }[]) => items.some((item) =>
    pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"))
  );

  return (
    <>
      {isOpen && <button type="button" aria-label="Close navigation" onClick={() => closeMenu()} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
      <aside ref={sidebarRef} id="admin-navigation" aria-label="Admin navigation" tabIndex={-1} className={`fixed inset-y-0 left-0 z-50 flex w-[min(18rem,86vw)] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 print:hidden lg:w-64 lg:translate-x-0 lg:shadow-none ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex min-h-[76px] items-center justify-between border-b border-slate-100 px-5">
          <Link href="/admin" onClick={() => closeMenu(false)} className="flex min-w-0 items-center gap-3">
            <img src={settings.logo_path || "/logo.png"} alt={settings.school_name} className="h-10 w-10 shrink-0 object-contain" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-slate-900">{settings.school_name}</span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Admin workspace</span>
              <span className="mt-1 block text-[10px] leading-4 text-indigo-700">{settings.motto}</span>
            </span>
          </Link>
          <button type="button" onClick={() => closeMenu()} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden">×</button>
        </div>
        <nav aria-label="Main admin sections" className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-4">
          {menuGroups.map((group) => {
            const active = isGroupActive(group.items);
            return (
              <details key={group.title} open={active || group.title === "Overview"} className="group rounded-xl">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 [&::-webkit-details-marker]:hidden">
                  {group.title}
                  <span aria-hidden="true" className="text-base transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <ul className="mt-1 space-y-1 pb-2">
                  {group.items.map((item) => {
                    const selected = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
                    return (
                      <li key={item.href}>
                        <Link href={item.href} onClick={() => closeMenu(false)} aria-current={selected ? "page" : undefined}
                          className={`flex min-h-11 items-center rounded-lg border-l-[3px] px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${selected ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
                          {item.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 px-5 py-3 text-[11px] leading-4 text-slate-500">{settings.motto || settings.school_name}</div>
      </aside>
    </>
  );
}

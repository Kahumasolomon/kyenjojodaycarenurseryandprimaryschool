"use client";

import { useRef, useState } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminBackButton from "@/components/admin/AdminBackButton";
import type { PublicSettings } from "@/lib/settings";

export default function AdminShell({
  user,
  bell,
  settings,
  children,
}: {
  user: any;
  bell: React.ReactNode;
  settings: PublicSettings;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar isOpen={isOpen} setIsOpen={setIsOpen} triggerRef={menuTriggerRef} settings={settings} />
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-3 px-3 sm:px-5 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button ref={menuTriggerRef} type="button" onClick={() => setIsOpen(true)} aria-label="Open navigation" aria-expanded={isOpen} aria-controls="admin-navigation"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 lg:hidden">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 sm:text-base">{settings.school_name}</p>
                <p className="truncate text-[11px] text-slate-500 sm:text-xs">{settings.motto || settings.school_name}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              {bell}
              <div className="hidden border-l border-slate-200 pl-4 text-right sm:block">
                <p className="max-w-40 truncate text-sm font-semibold text-slate-800">{user.name}</p>
                <p className="text-xs text-slate-500">Administrator</p>
              </div>
              <form action="/admin/logout" method="post">
                <button type="submit" className="min-h-11 rounded-xl px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:px-4 sm:text-sm">Sign out</button>
              </form>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
          <AdminBackButton />
          {children}
        </main>
      </div>
    </div>
  );
}

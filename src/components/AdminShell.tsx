"use client";

import { useState } from "react";
import AdminSidebar from "./AdminSidebar";

export default function AdminShell({ 
  user, 
  bell, 
  children 
}: { 
  user: any, 
  bell: React.ReactNode, 
  children: React.ReactNode 
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-hidden">
      
      {/* Sidebar (Slide-out) */}
      <AdminSidebar isOpen={isOpen} setIsOpen={setIsOpen} />

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col lg:pl-64 w-full h-screen overflow-hidden">
        
        {/* MOBILE TOP HEADER (Single row, clean) */}
        <header className="lg:hidden bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsOpen(true)} 
              className="p-2 text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <img src="/logo.png" alt="Logo" className="h-8 w-auto object-contain" />
            <span className="font-bold text-primary text-sm hidden sm:block">Admin</span>
          </div>
          
          <div className="flex items-center gap-3">
            {bell}
            <form action="/admin/logout" method="post">
              <button type="submit" className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-md hover:bg-red-100 transition">
                Logout
              </button>
            </form>
          </div>
        </header>

        {/* DESKTOP TOP HEADER */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-30">
          <h1 className="text-lg font-semibold text-gray-800">School Management System</h1>
          <div className="flex items-center gap-6">
            {bell}
            <div className="flex items-center gap-3 border-l border-gray-200 pl-6">
              <div className="text-right">
                <div className="text-sm font-bold text-gray-800">{user.name}</div>
                <div className="text-xs text-gray-500">{user.role}</div>
              </div>
              <form action="/admin/logout" method="post">
                <button type="submit" className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100 transition">
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT (Scrollable area) */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          {children}
        </main>

      </div>
    </div>
  );
}
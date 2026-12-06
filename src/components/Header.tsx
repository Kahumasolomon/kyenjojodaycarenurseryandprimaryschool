"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { school, navItems } from "@/lib/content";

export default function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
        
        {/* Logo & Name - Visible on Mobile and Desktop */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3" onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="School Logo" className="h-10 sm:h-12 w-auto object-contain" />
          <div className="leading-tight">
            <div className="text-xs sm:text-lg font-bold text-primary max-w-[200px] sm:max-w-none">
              Kyenjojo Daycare Nursery and Primary School
            </div>
            <div className="text-[8px] sm:text-[10px] text-accent font-semibold tracking-wider uppercase mt-0.5">
              {school.motto}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm font-semibold text-gray-700 hover:text-accent transition-colors">
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Link 
            href="/login" 
            className="hidden sm:inline-flex rounded-lg bg-accent px-5 py-2 text-sm font-bold text-white shadow-md hover:bg-accent-dark transition"
          >
            Portal Login
          </Link>
          
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden rounded-md p-1.5 text-primary hover:bg-gray-100"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {open && (
        <div className="lg:hidden border-t border-gray-100 bg-white absolute w-full shadow-lg rounded-b-2xl">
          <nav aria-label="Mobile primary" className="px-4 py-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 hover:text-accent"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-gray-100 mt-2">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="block w-full text-center rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-white shadow-md"
              >
                Portal Login
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
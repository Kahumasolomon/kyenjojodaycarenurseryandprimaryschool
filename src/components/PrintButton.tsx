"use client";

import { useState, useEffect } from "react";
import DownloadPDFButton from "./admin/DownloadPDFButton";

export default function PrintButton() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check if screen is smaller than 768px (mobile/tablet)
    setIsMobile(window.innerWidth < 768);
  }, []);

  if (isMobile) {
    return <DownloadPDFButton />;
  }

  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-primary-dark transition print:hidden w-full sm:w-auto"
    >
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
      </svg>
      Print / Save as PDF
    </button>
  );
}
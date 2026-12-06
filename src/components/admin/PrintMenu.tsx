"use client";

import { useState } from "react";
import DirectPDF from "./DirectPDF";

export default function PrintMenu({ learners }: { learners: any[] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        Print
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-64 rounded-lg bg-white shadow-xl border border-gray-100 z-50 overflow-hidden">
            <div className="py-2 space-y-1 px-2">
              <div className="px-2 py-1">
                <DirectPDF type="blank" />
                <p className="text-[10px] text-gray-500 mt-1 text-center">Blank Admission Form</p>
              </div>
              <div className="px-2 py-1 border-t border-gray-100">
                <DirectPDF type="list" learners={learners} />
                <p className="text-[10px] text-gray-500 mt-1 text-center">Filtered Learner List</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
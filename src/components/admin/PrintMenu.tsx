"use client";

import { useState } from "react";
import PrintModal from "./PrintModal";

export default function PrintMenu({ learners }: { learners: any[] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border-2 border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition shadow-sm"
      >
        <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
        Print
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white shadow-xl border border-gray-100 z-50 overflow-hidden py-2">
            <div className="px-2 py-1">
              <div className="flex justify-between items-center bg-gray-50 rounded-lg p-2 mb-2">
                <span className="text-xs font-bold text-gray-700">Blank Form</span>
                <PrintModal title="Blank Admission Form" type="blank" buttonText="Open" buttonStyle="icon" />
              </div>
              <div className="flex justify-between items-center bg-gray-50 rounded-lg p-2">
                <span className="text-xs font-bold text-gray-700">Filtered List</span>
                <PrintModal title="Filtered Learners List" type="list" learners={learners} buttonText="Open" buttonStyle="icon" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
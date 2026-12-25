"use client";

import { useState } from "react";
import PrintModal from "./PrintModal";

type PrintFilters = {
  q?: string;
  class?: string;
  sex?: string;
  fees?: string;
  att?: string;
  date?: string;
  status?: string;
  year?: string;
};

export default function PrintMenu({ filters, logoPath = "/logo.png", motto = "", schoolName = "School", location = "", phone = "", email = "" }: { filters: PrintFilters; logoPath?: string; motto?: string; schoolName?: string; location?: string; phone?: string; email?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [learners, setLearners] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  async function loadPrintList() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      const response = await fetch(`/api/admin/learners/print?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the filtered learner list.");
      const data = await response.json();
      setLearners(data.learners || []);
      setLoaded(true);
      setIsOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load the filtered learner list.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative inline-block text-left">
      <button type="button" aria-haspopup="menu" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-11 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
        Print
      </button>

      {isOpen && (
        <>
          <button type="button" aria-label="Close print menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />
          <div role="menu" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
            <div className="space-y-1 px-2 py-1">
              <div className="flex items-center justify-between rounded bg-gray-50 p-1.5">
                <span className="pl-1 text-xs font-semibold text-gray-700">Blank Form</span>
                <PrintModal title="Blank Admission Form" type="blank" buttonText="Open" buttonStyle="icon" logoPath={logoPath} motto={motto} schoolName={schoolName} location={location} phone={phone} email={email} />
              </div>
              <div className="flex items-center justify-between rounded bg-gray-50 p-1.5">
                <span className="pl-1 text-xs font-semibold text-gray-700">Filtered List</span>
                <button type="button" disabled={loading} onClick={() => void loadPrintList()} className="min-h-9 rounded-md border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 disabled:opacity-50">
                  {loading ? "Loading…" : "Load"}
                </button>
              </div>
              {error && <p role="alert" className="px-2 py-1 text-xs text-red-700">{error}</p>}
            </div>
          </div>
        </>
      )}
      {loaded && <PrintModal title="Filtered Learners List" type="list" learners={learners} buttonText={`Open filtered list (${learners.length})`} buttonStyle="primary" logoPath={logoPath} motto={motto} schoolName={schoolName} location={location} phone={phone} email={email} />}
    </div>
  );
}

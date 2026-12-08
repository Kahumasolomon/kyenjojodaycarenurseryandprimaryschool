"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";
import Toast from "@/components/ui/Toast";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  const handleLoad = async () => {
    setShowConfirm(false);
    setLoading(true);
    const res = await loadDefaultSubjectsAction();
    setLoading(false);
    
    if (res.success) {
      setToast({ msg: "Standard Ugandan subjects loaded successfully!", type: "success" });
      router.refresh();
    } else {
      setToast({ msg: "Failed to load subjects.", type: "error" });
    }
  };

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={loading}
        className="flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-accent-dark transition disabled:opacity-50"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        {loading ? "Loading..." : "Load Default Subjects"}
      </button>

      {/* Custom Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Load Curriculum?</h3>
            <p className="text-sm text-gray-500 mb-6">
              This will add the standard Ugandan Nursery and Primary subjects to your Master List. It will not duplicate existing subjects.
            </p>
            <div className="flex gap-3 justify-center w-full">
              <button onClick={() => setShowConfirm(false)} className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">Cancel</button>
              <button onClick={handleLoad} className="flex-1 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition">Yes, Load</button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  const handleLoadDefaults = async () => {\n    if (loading) return;
    if (!confirm("This will automatically add English, Math, Science, SST, and RE to your subjects list. Continue?")) return;
    
    setLoading(true);
    const res = await loadDefaultSubjectsAction();
    setLoading(false);
    
    // Safely check if res exists and has success
    if (res && res.success) {
      setToast({ msg: "Standard Ugandan subjects loaded successfully!", type: "success" });
      router.refresh();
      setTimeout(() => setToast(null), 3000);
    } else {
      setToast({ msg: "Failed to load subjects. Please try again.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="relative">
      {toast && (
        <div role="status" aria-live="polite" className={`absolute right-0 top-12 z-50 max-w-[min(20rem,calc(100vw-2rem))] whitespace-normal rounded px-4 py-2 text-sm font-semibold shadow-lg ${
          toast.type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
        }`}>
          {toast.msg}
        </div>
      )}
      
      <button 
        onClick={handleLoadDefaults}
        disabled={loading}
        className="inline-flex min-h-11 items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Loading..." : "Load Standard Subjects"}
      </button>
    </div>
  );
}
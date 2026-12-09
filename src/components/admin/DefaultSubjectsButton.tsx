"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  const handleLoadDefaults = async () => {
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
        <div className={`absolute top-12 right-0 whitespace-nowrap rounded px-4 py-2 text-sm font-semibold shadow-lg z-50 ${
          toast.type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
        }`}>
          {toast.msg}
        </div>
      )}
      
      <button 
        onClick={handleLoadDefaults}
        disabled={loading}
        className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm disabled:opacity-50"
      >
        {loading ? "Loading..." : "Load Standard Subjects"}
      </button>
    </div>
  );
}
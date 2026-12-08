"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLoad = async () => {
    if (!confirm("This will load the standard Ugandan Curriculum subjects into your system. Continue?")) return;
    
    setLoading(true);
    const res = await loadDefaultSubjectsAction();
    setLoading(false);
    
    if (res.success) {
      router.refresh();
    } else {
      alert("Failed to load subjects.");
    }
  };

  return (
    <button
      onClick={handleLoad}
      disabled={loading}
      className="flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-accent-dark transition disabled:opacity-50"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
      </svg>
      {loading ? "Loading..." : "Load Default Subjects"}
    </button>
  );
}
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLoadDefaults = async () => {
    if (!confirm("This will automatically add English, Math, Science, SST, and RE to your subjects list. Continue?")) return;
    
    setLoading(true);
    await loadDefaultSubjectsAction();
    setLoading(false);
    router.refresh();
  };

  return (
    <button 
      onClick={handleLoadDefaults}
      disabled={loading}
      className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm disabled:opacity-50"
    >
      {loading ? "Loading..." : "Load Standard Subjects"}
    </button>
  );
}
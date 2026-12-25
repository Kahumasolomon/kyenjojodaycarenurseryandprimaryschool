"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadDefaultSubjectsAction } from "@/app/admin/subjects/actions";

export default function DefaultSubjectsButton() {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [hasError, setHasError] = useState(false);
  const router = useRouter();

  const handleLoadDefaults = async () => {
    if (loading || !confirm("This will automatically add English, Math, Science, SST, and RE to your subjects list. Continue?")) return;

    setLoading(true);
    setFeedback("");
    setHasError(false);
    try {
      await loadDefaultSubjectsAction();
      setFeedback("Standard subjects loaded.");
      router.refresh();
    } catch {
      setHasError(true);
      setFeedback("Could not load standard subjects. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleLoadDefaults}
        disabled={loading}
        aria-busy={loading}
        className="inline-flex min-h-11 items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Loading..." : "Load Standard Subjects"}
      </button>
      {feedback && (
        <p role={hasError ? "alert" : "status"} aria-live={hasError ? "assertive" : "polite"} className={hasError ? "text-sm text-red-700" : "text-sm text-green-700"}>
          {feedback}
        </p>
      )}
    </div>
  );
}

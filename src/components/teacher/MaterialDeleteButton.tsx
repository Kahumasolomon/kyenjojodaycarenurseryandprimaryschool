"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLearningMaterialAction } from "@/app/teacher/materials/actions";

export default function MaterialDeleteButton({ materialId }: { materialId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteLearningMaterialAction(materialId);
      if (result.success) {
        setConfirmOpen(false);
        router.refresh();
      } else {
        setError(result.error || "The document could not be deleted. Please try again.");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
      >
        Delete
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !pending) setConfirmOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-material-title"
            aria-describedby="delete-material-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M5.5 20h13a1.5 1.5 0 0 0 1.3-2.25l-6.5-11.5a1.5 1.5 0 0 0-2.6 0l-6.5 11.5A1.5 1.5 0 0 0 5.5 20Z" />
                </svg>
              </div>
              <div className="min-w-0">
                <h2 id="delete-material-title" className="text-lg font-bold text-slate-900">
                  Delete this PDF?
                </h2>
                <p id="delete-material-description" className="mt-1 text-sm leading-6 text-slate-600">
                  This document will be removed from the teacher&apos;s materials and will no longer be available to parents or learners. This action cannot be undone.
                </p>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={pending}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Keep document
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Deleting…" : "Yes, delete PDF"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

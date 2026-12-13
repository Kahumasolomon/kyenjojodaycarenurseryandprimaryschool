"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTeacherAction } from "@/app/admin/teachers/actions";

type Props = { teacherId: string; teacherName: string };

export default function DeleteTeacherButton({ teacherId, teacherName }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.set("id", teacherId);
      const result = await deleteTeacherAction(data);
      if (!result.success) {
        setError(result.error || "The teacher account could not be deleted.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("The teacher account could not be deleted. Please refresh and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setError(""); setOpen(true); }}
        className="text-xs font-semibold text-red-700 underline underline-offset-2 hover:text-red-900"
      >
        Delete
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-teacher-title"
            aria-describedby="delete-teacher-description"
            className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-lg font-bold text-red-700">!</span>
              <div className="min-w-0">
                <h2 id="delete-teacher-title" className="text-base font-semibold text-gray-900">Delete teacher account?</h2>
                <p id="delete-teacher-description" className="mt-2 break-words text-sm leading-6 text-gray-600">
                  You are about to delete <strong>{teacherName}</strong>'s teacher login and profile. This action cannot be undone. Check the teacher's responsibilities and related school records before continuing.
                </p>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => setOpen(false)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDelete}
                className="w-full rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {busy ? "Deleting..." : "Delete teacher"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

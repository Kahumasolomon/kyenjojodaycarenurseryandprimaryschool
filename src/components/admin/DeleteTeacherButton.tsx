"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTeacherAction } from "@/app/admin/teachers/actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

type Props = { teacherId: string; teacherName: string };

export default function DeleteTeacherButton({ teacherId, teacherName }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const data = new FormData(); data.set("id", teacherId);
      const result = await deleteTeacherAction(data);
      if (!result.success) { setError(result.error || "The teacher account could not be deleted."); return; }
      setOpen(false); router.refresh();
    } catch {
      setError("The teacher account could not be deleted. Please refresh and try again.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <button type="button" onClick={() => { setError(""); setOpen(true); }} className="inline-flex min-h-10 items-center rounded-md px-2 text-xs font-semibold text-red-700 underline underline-offset-2 hover:bg-red-50 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">Delete</button>
      <ConfirmationModal
        isOpen={open}
        title={`Delete ${teacherName}'s teacher account?`}
        message={error || `This removes ${teacherName}'s teacher login and profile. Check their class and subject responsibilities and related school records before continuing. This action cannot be undone.`}
        confirmLabel="Delete teacher"
        isPending={busy}
        onCancel={() => setOpen(false)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

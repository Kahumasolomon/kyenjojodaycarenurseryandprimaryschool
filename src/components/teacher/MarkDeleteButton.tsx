"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMarkAction } from "@/app/teacher/marks/actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function MarkDeleteButton({ markId, learnerName }: { markId: string; learnerName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function remove() {
    setError("");
    startTransition(async () => {
      const result = await deleteMarkAction(markId);
      if (result.success) {
        setOpen(false);
        router.refresh();
      } else {
        setError(result.error || "The mark could not be deleted.");
      }
    });
  }
  return (
    <>
      <button type="button" onClick={() => { setError(""); setOpen(true); }} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:ring-offset-2">Delete mark</button>
      <ConfirmationModal
        isOpen={open}
        title="Delete this learner's mark?"
        message={error || `This will permanently remove the saved mark for ${learnerName} from this exam and subject. It will no longer appear in linked learner results and reports. This cannot be undone.`}
        confirmLabel="Delete mark"
        isPending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={remove}
      />
    </>
  );
}

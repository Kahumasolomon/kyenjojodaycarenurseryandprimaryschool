"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLearningMaterialAction } from "@/app/teacher/materials/actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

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
      <button type="button" onClick={() => { setError(null); setConfirmOpen(true); }} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2">
        Delete
      </button>
      <ConfirmationModal
        isOpen={confirmOpen}
        title="Delete this PDF?"
        message={error ?? "This document will be removed from the teacher's materials and will no longer be available to parents or learners. This action cannot be undone."}
        confirmLabel="Delete PDF"
        isPending={pending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}

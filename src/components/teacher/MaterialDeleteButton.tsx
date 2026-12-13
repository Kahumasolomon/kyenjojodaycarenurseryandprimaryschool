"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLearningMaterialAction } from "@/app/teacher/materials/actions";

export default function MaterialDeleteButton({ materialId }: { materialId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    const confirmed = window.confirm(
      "Delete this uploaded PDF? It will be removed from the teacher and parent/learner materials lists."
    );
    if (!confirmed) return;

    setError(null);
    startTransition(async () => {
      const result = await deleteLearningMaterialAction(materialId);
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error || "The document could not be deleted.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <p role="alert" className="max-w-48 text-right text-xs text-red-700">{error}</p>}
    </div>
  );
}

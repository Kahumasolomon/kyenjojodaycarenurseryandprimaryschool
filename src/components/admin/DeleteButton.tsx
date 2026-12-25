"use client";

import { useState } from "react";
import { deleteLearnerAction } from "@/app/admin/learners/actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function DeleteButton({ id }: { id: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    const formData = new FormData();
    formData.set("id", id);
    try {
      await deleteLearnerAction(formData);
      setIsOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">
        Delete
      </button>
      <ConfirmationModal
        isOpen={isOpen}
        title="Delete this learner?"
        message="This will permanently remove the learner and associated records. This action cannot be undone."
        confirmLabel="Delete learner"
        isPending={isDeleting}
        onCancel={() => setIsOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}

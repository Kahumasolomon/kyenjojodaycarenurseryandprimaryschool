"use client";

import { useRef, useState } from "react";
import { deleteStaffAction } from "@/app/admin/staff/actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function DeleteStaffButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center rounded-md px-2 text-xs font-semibold text-red-700 underline underline-offset-2 hover:bg-red-50 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">Delete</button>
      <form ref={formRef} action={deleteStaffAction} className="hidden"><input type="hidden" name="id" value={id} /></form>
      <ConfirmationModal isOpen={open} title={`Delete ${name}'s staff profile?`} message="This removes the staff profile from the school website. This action cannot be undone." confirmLabel="Delete profile" onCancel={() => setOpen(false)} onConfirm={() => formRef.current?.requestSubmit()} />
    </>
  );
}

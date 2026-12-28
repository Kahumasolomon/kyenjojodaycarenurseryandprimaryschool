"use client";

import { useRef, useState } from "react";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function ConfirmSubmitButton({
  action,
  fields,
  title,
  message,
  confirmLabel = "Confirm",
  buttonLabel = "Delete",
  buttonClassName = "inline-flex min-h-10 items-center rounded-md px-2 text-xs font-semibold text-red-700 underline underline-offset-2 hover:bg-red-50 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2",
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  title: string;
  message: string;
  confirmLabel?: string;
  buttonLabel?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function confirmAndSubmit() {
    // Dismiss the confirmation immediately after the user's explicit confirmation.
    // The server action then proceeds independently and any redirect/result is shown
    // by the destination page or the form that owns the action.
    setOpen(false);
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClassName}>{buttonLabel}</button>
      <form ref={formRef} action={action} className="hidden">
        {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      </form>
      <ConfirmationModal isOpen={open} title={title} message={message} confirmLabel={confirmLabel} onCancel={() => setOpen(false)} onConfirm={confirmAndSubmit} />
    </>
  );
}

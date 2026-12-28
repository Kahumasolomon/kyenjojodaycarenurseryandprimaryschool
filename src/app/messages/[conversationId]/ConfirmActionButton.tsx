"use client";

import { useRef, useState } from "react";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function ConfirmActionButton({
  action,
  messageId,
  children = "Delete",
}: {
  action: (formData: FormData) => void | Promise<void>;
  messageId: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function confirmAndSubmit() {
    // Close the dialog as soon as the user confirms, including on small screens.
    setOpen(false);
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block min-h-11 w-full rounded-md px-3 text-left text-xs font-medium text-rose-600 hover:bg-rose-50">
        {children}
      </button>
      <form ref={formRef} action={action} className="hidden">
        <input type="hidden" name="messageId" value={messageId} />
      </form>
      <ConfirmationModal
        isOpen={open}
        title="Delete this message?"
        message="It will be removed from this conversation for everyone. This cannot be undone."
        confirmLabel="Delete message"
        onCancel={() => setOpen(false)}
        onConfirm={confirmAndSubmit}
      />
    </>
  );
}

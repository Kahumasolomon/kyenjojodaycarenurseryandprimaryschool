"use client";

import { useState } from "react";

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

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block min-h-9 w-full rounded-md px-3 text-left text-xs font-medium text-rose-600 hover:bg-rose-50">
        {children}
      </button>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="delete-message-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="delete-message-title" className="text-base font-bold text-slate-900">Delete this message?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">It will be removed from this conversation for everyone. This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <form action={action}>
                <input type="hidden" name="messageId" value={messageId} />
                <button type="submit" className="min-h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700">Delete message</button>
              </form>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

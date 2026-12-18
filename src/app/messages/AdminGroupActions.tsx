"use client";

import { useRef, useState } from "react";
import { deleteConversationForEveryoneAction, renameGroupConversationAction } from "./actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function AdminGroupActions({ conversationId, title }: { conversationId: string; title: string }) {
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteFormRef = useRef<HTMLFormElement>(null);

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button type="button" onClick={() => setRenaming(true)} className="min-h-9 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50">Rename</button>
      <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-9 rounded-lg border border-rose-200 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50">Delete</button>

      {renaming && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="admin-rename-group" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="admin-rename-group" className="text-lg font-bold text-slate-900">Rename group</h2>
            <p className="mt-1 text-sm text-slate-500">All members will see the updated group name.</p>
            <form action={renameGroupConversationAction} className="mt-4 space-y-3">
              <input type="hidden" name="conversationId" value={conversationId} />
              <input name="title" required maxLength={100} defaultValue={title} aria-label="New group name" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRenaming(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold">Cancel</button>
                <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white">Save name</button>
              </div>
            </form>
          </section>
        </div>
      )}

      <form ref={deleteFormRef} action={deleteConversationForEveryoneAction} className="hidden">
        <input type="hidden" name="conversationId" value={conversationId} />
      </form>
      <ConfirmationModal
        isOpen={confirmDelete}
        title={`Delete “${title}” for everyone?`}
        message="This permanently removes the group and its messages for all members. This cannot be undone."
        confirmLabel="Delete group"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteFormRef.current?.requestSubmit()}
      />
    </div>
  );
}

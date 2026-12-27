"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ConfirmationModal from "@/components/admin/ConfirmationModal";
import {
  clearConversationForMeAction,
  deleteConversationForEveryoneAction,
  hideConversationForMeAction,
  renameGroupConversationAction,
} from "../actions";

type PendingAction = "clear" | "hide" | "delete" | null;

export default function ConversationMoreMenu({
  conversationId,
  isAdmin,
  isGroup,
  canManageGroup,
  isSystemManaged,
  currentTitle,
  hasOfficialAnnouncements = false,
}: {
  conversationId: string;
  isAdmin: boolean;
  isGroup: boolean;
  canManageGroup: boolean;
  isSystemManaged: boolean;
  currentTitle: string;
  hasOfficialAnnouncements?: boolean;
}) {
  const [pending, setPending] = useState<PendingAction>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const actionFormRef = useRef<HTMLFormElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function dismissMenu(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        menuRef.current?.removeAttribute("open");
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") menuRef.current?.removeAttribute("open");
    }
    document.addEventListener("pointerdown", dismissMenu);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismissMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function closeMenu() {
    menuRef.current?.removeAttribute("open");
  }

  const confirmation = pending === "clear"
    ? { title: "Clear this chat?", body: "Messages will disappear only from your view. Other participants will keep their copies.", button: "Clear chat", action: clearConversationForMeAction }
    : pending === "hide"
      ? { title: "Delete this chat for you?", body: "This conversation will be removed from your chat list only. Other participants will not be affected.", button: "Delete for me", action: hideConversationForMeAction }
      : pending === "delete"
        ? { title: isGroup ? "Delete this group for everyone?" : "Delete this conversation for everyone?", body: "This hides the conversation and its messages for every participant. Records are retained for school audit and retention; official announcements and system-managed groups are protected. This cannot be undone from this menu.", button: "Delete for everyone", action: deleteConversationForEveryoneAction }
        : null;

  return (
    <>
      <details ref={menuRef} className="relative shrink-0">
        <summary aria-label="Conversation options" title="Conversation options" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-slate-200 text-xl font-bold text-slate-600 hover:bg-slate-50 hover:text-[#1E40AF] [&::-webkit-details-marker]:hidden">⋮</summary>
        <div className="absolute right-0 top-11 z-30 min-w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <Link onClick={closeMenu} href="/messages" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">All chats</Link>
          <Link onClick={closeMenu} href="/messages?view=contacts" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Contacts</Link>
          <Link onClick={closeMenu} href="/messages?view=groups" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Groups</Link>
          {canManageGroup && isGroup && !isSystemManaged && (
            <>
              <div className="my-1 border-t border-slate-100" />
              <button type="button" onClick={() => { closeMenu(); setRenameOpen(true); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Rename group</button>
            </>
          )}
          <div className="my-1 border-t border-slate-100" />
          <button type="button" onClick={() => { closeMenu(); setPending("clear"); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Clear chat for me</button>
          <button type="button" onClick={() => { closeMenu(); setPending("hide"); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete chat for me</button>
          {isAdmin && !isSystemManaged && !hasOfficialAnnouncements && <button type="button" onClick={() => { closeMenu(); setPending("delete"); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">{isGroup ? "Delete group for everyone" : "Delete for everyone"}</button>}
        </div>
      </details>

      {renameOpen && canManageGroup && isGroup && !isSystemManaged && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="rename-group-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="rename-group-title" className="text-lg font-bold text-slate-900">Rename group</h2>
            <p className="mt-1 text-sm text-slate-500">The new name will be shown to every group member.</p>
            <form action={renameGroupConversationAction} className="mt-4 space-y-3">
              <input type="hidden" name="conversationId" value={conversationId} />
              <label className="block text-xs font-semibold text-slate-700" htmlFor="group-new-title">Group name</label>
              <input id="group-new-title" name="title" required maxLength={100} defaultValue={currentTitle} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRenameOpen(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700">Cancel</button>
                <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white hover:bg-indigo-800">Save name</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {confirmation && pending && (
        <>
          <form ref={actionFormRef} action={confirmation.action} className="hidden">
            <input type="hidden" name="conversationId" value={conversationId} />
          </form>
          <ConfirmationModal
            isOpen
            title={confirmation.title}
            message={confirmation.body}
            confirmLabel={confirmation.button}
            onCancel={() => setPending(null)}
            onConfirm={() => actionFormRef.current?.requestSubmit()}
          />
        </>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ConfirmationModal from "@/components/admin/ConfirmationModal";
import {
  deleteConversationMessageForEveryoneAction,
  forwardConversationMessageAction,
  hideConversationMessageAction,
} from "../actions";

type Contact = { id: string; name: string; role: string };

export default function MessageMoreMenu({ messageId, conversationId, content, canReply, isAdmin, contacts }: {
  messageId: string; conversationId: string; content: string; canReply: boolean; isAdmin: boolean; contacts: Contact[];
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteFormRef = useRef<HTMLFormElement>(null);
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

  async function copyMessage() {
    try { await navigator.clipboard.writeText(content); }
    catch { window.prompt("Copy this message:", content); }
  }

  return (
    <>
      <details ref={menuRef} className="relative">
        <summary aria-label="Message actions" title="Message actions" className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full text-lg font-bold text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 [&::-webkit-details-marker]:hidden">⋮</summary>
        <div className="absolute bottom-full right-0 z-30 mb-1 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {canReply && <Link onClick={closeMenu} href={`/messages/${conversationId}?replyTo=${messageId}#composer`} className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-emerald-50">↩ Reply</Link>}
          <button type="button" onClick={() => { closeMenu(); void copyMessage(); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Copy message</button>
          {contacts.length > 0 && (
            <form action={forwardConversationMessageAction} onSubmit={closeMenu} className="border-t border-slate-100 px-2 py-2">
              <input type="hidden" name="messageId" value={messageId} />
              <label className="mb-1 block px-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Forward to contact</label>
              <select name="receiverId" required defaultValue="" className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700">
                <option value="" disabled>Select contact…</option>
                {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name} · {contact.role.replace("_", " ")}</option>)}
              </select>
              <button type="submit" className="mt-2 min-h-9 w-full rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">Forward</button>
            </form>
          )}
          <form action={hideConversationMessageAction} onSubmit={closeMenu} className="border-t border-slate-100 pt-1">
            <input type="hidden" name="messageId" value={messageId} />
            <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete for me</button>
          </form>
          {isAdmin && <button type="button" onClick={() => { closeMenu(); setConfirmDelete(true); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete for everyone</button>}
        </div>
      </details>
      {isAdmin && (
        <>
          <form ref={deleteFormRef} action={deleteConversationMessageForEveryoneAction} className="hidden">
            <input type="hidden" name="messageId" value={messageId} />
          </form>
          <ConfirmationModal isOpen={confirmDelete} title="Delete this message for everyone?" message="The message will be removed from every participant's conversation. This cannot be undone." confirmLabel="Delete message" onCancel={() => setConfirmDelete(false)} onConfirm={() => deleteFormRef.current?.requestSubmit()} />
        </>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ConfirmationModal from "@/components/admin/ConfirmationModal";
import {
  deleteConversationMessageForEveryoneAction,
  editSchoolAnnouncementAction,
  forwardConversationMessageAction,
  hideConversationMessageAction,
  toggleConversationMessageReactionAction,
} from "../actions";

type Contact = { id: string; name: string; role: string };
type Revision = { id: string; previousTitle: string; previousContent: string; createdAt: string; editorName: string };

export default function MessageMoreMenu({
  messageId, conversationId, content, canReply, contacts,
  isAnnouncement = false, canEditAnnouncement = false, announcementTitle = "", editHistory = [], canDeleteForEveryone = false,
}: {
  messageId: string; conversationId: string; content: string; canReply: boolean; contacts: Contact[];
  isAnnouncement?: boolean; canEditAnnouncement?: boolean; announcementTitle?: string; editHistory?: Revision[]; canDeleteForEveryone?: boolean;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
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
    const bubble = menuRef.current?.closest<HTMLElement>("[data-message-bubble]");
    let pressTimer: ReturnType<typeof setTimeout> | null = null;
    const clearPress = () => { if (pressTimer) clearTimeout(pressTimer); pressTimer = null; };
    const openFromGesture = (event: Event) => {
      event.preventDefault();
      clearPress();
      menuRef.current?.setAttribute("open", "");
    };
    const startPress = (event: PointerEvent) => {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      clearPress();
      pressTimer = setTimeout(() => {
        menuRef.current?.setAttribute("open", "");
        pressTimer = null;
      }, 480);
    };
    document.addEventListener("pointerdown", dismissMenu);
    document.addEventListener("keydown", handleKeyDown);
    bubble?.addEventListener("pointerdown", startPress);
    bubble?.addEventListener("pointerup", clearPress);
    bubble?.addEventListener("pointerleave", clearPress);
    bubble?.addEventListener("pointercancel", clearPress);
    bubble?.addEventListener("contextmenu", openFromGesture);
    return () => {
      clearPress();
      document.removeEventListener("pointerdown", dismissMenu);
      document.removeEventListener("keydown", handleKeyDown);
      bubble?.removeEventListener("pointerdown", startPress);
      bubble?.removeEventListener("pointerup", clearPress);
      bubble?.removeEventListener("pointerleave", clearPress);
      bubble?.removeEventListener("pointercancel", clearPress);
      bubble?.removeEventListener("contextmenu", openFromGesture);
    };
  }, []);

  function closeMenu() { menuRef.current?.removeAttribute("open"); }
  async function copyMessage() {
    try { await navigator.clipboard.writeText(content); }
    catch { window.prompt("Copy this message:", content); }
  }

  return (
    <>
      <details ref={menuRef} className="relative">
        <summary aria-label="Message actions (or press and hold a message)" title="Message actions" className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full text-lg font-bold text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 [&::-webkit-details-marker]:hidden">⋮</summary>
        <div className="absolute bottom-full right-0 z-40 mb-1 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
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
          <div className="flex items-center gap-1 border-t border-slate-100 px-2 py-2">{["👍","❤️","😂","😮","😢","🙏"].map((emoji) => <form key={emoji} action={toggleConversationMessageReactionAction}><input type="hidden" name="messageId" value={messageId} /><input type="hidden" name="emoji" value={emoji} /><button type="submit" aria-label={"React " + emoji} className="flex h-8 w-8 items-center justify-center rounded-full text-base hover:bg-emerald-50">{emoji}</button></form>)}</div>
          {isAnnouncement && canEditAnnouncement && <button type="button" onClick={() => { closeMenu(); setEditOpen(true); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Edit announcement</button>}
          {isAnnouncement && editHistory.length > 0 && <a href={`#announcement-history-${messageId}`} onClick={closeMenu} className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">View edit history ({editHistory.length})</a>}
          <form action={hideConversationMessageAction} onSubmit={closeMenu} className="border-t border-slate-100 pt-1">
            <input type="hidden" name="messageId" value={messageId} />
            <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete for me</button>
          </form>
          {!isAnnouncement && canDeleteForEveryone && <button type="button" onClick={() => { closeMenu(); setConfirmDelete(true); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete for everyone</button>}
        </div>
      </details>
      {isAnnouncement && editHistory.length > 0 && (
        <details id={`announcement-history-${messageId}`} className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
          <summary className="cursor-pointer text-[11px] font-semibold text-amber-900">Announcement edit history · {editHistory.length}</summary>
          <ol className="mt-2 space-y-2">
            {editHistory.map((revision) => <li key={revision.id} className="rounded-lg bg-white/80 p-2 text-[11px] text-slate-700">
              <p className="font-semibold">Previous version · {new Date(revision.createdAt).toLocaleString()} · edited by {revision.editorName}</p>
              <p className="mt-1 font-semibold">{revision.previousTitle}</p>
              <p className="mt-1 whitespace-pre-wrap">{revision.previousContent}</p>
            </li>)}
          </ol>
        </details>
      )}
      {editOpen && isAnnouncement && canEditAnnouncement && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby={`edit-announcement-${messageId}`} className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id={`edit-announcement-${messageId}`} className="text-lg font-bold text-slate-900">Edit published announcement</h2>
            <p className="mt-1 text-xs text-slate-500">The original announcement will be updated. Its previous version will remain in edit history and members will be notified.</p>
            <form action={editSchoolAnnouncementAction} className="mt-4 space-y-3">
              <input type="hidden" name="messageId" value={messageId} />
              <label className="block text-xs font-semibold text-slate-700">Announcement title
                <input name="title" required maxLength={100} defaultValue={announcementTitle} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Announcement message
                <textarea name="content" required maxLength={4000} rows={5} defaultValue={content} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditOpen(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700">Cancel</button>
                <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white">Save changes</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {canDeleteForEveryone && (
        <>
          <form ref={deleteFormRef} action={deleteConversationMessageForEveryoneAction} className="hidden">
            <input type="hidden" name="messageId" value={messageId} />
          </form>
          <ConfirmationModal isOpen={confirmDelete} title="Delete this message for everyone?" message="The message will be hidden from every participant. The deletion is recorded in the school audit log; official announcements are protected." confirmLabel="Delete message" onCancel={() => setConfirmDelete(false)} onConfirm={() => deleteFormRef.current?.requestSubmit()} />
        </>
      )}
    </>
  );
}

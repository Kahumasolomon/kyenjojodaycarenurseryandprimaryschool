"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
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
  const [editOpen, setEditOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardQuery, setForwardQuery] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLElement | null>(null);
  
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  function closeMenu() { setMenuOpen(false); }

  useEffect(() => {
    function dismissMenu(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (!bubbleRef.current?.contains(event.target) && !menuPanelRef.current?.contains(event.target)) closeMenu();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    function closeOnScroll() {
      closeMenu();
    }
    document.addEventListener("pointerdown", dismissMenu);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismissMenu);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, []);

  useEffect(() => {
    const bubble = menuRef.current?.parentElement?.closest<HTMLElement>("[data-message-bubble]");
    if (!bubble) return;
    bubbleRef.current = bubble;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let startX = 0;
    let startY = 0;
    const openAt = (x: number, y: number) => {
      const margin = 8;
      const width = Math.min(272, window.innerWidth - margin * 2);
      const maxHeight = Math.max(160, Math.min(520, window.innerHeight - margin * 2));
      const estimatedHeight = Math.min(360, maxHeight);
      const top = Math.max(margin, Math.min(y + 8, window.innerHeight - estimatedHeight - margin));
      const left = Math.max(margin, Math.min(x, window.innerWidth - width - margin));
      setMenuPosition({ top, left, maxHeight });
      setMenuOpen(true);
    };
    const contextMenu = (event: MouseEvent) => {
      event.preventDefault();
      openAt(event.clientX, event.clientY);
    };
    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || (event.target as HTMLElement).closest("button,a,input,textarea,form")) return;
      startX = event.clientX; startY = event.clientY;
      timer = setTimeout(() => openAt(startX, startY), 520);
    };
    const cancelPress = (event?: PointerEvent) => {
      if (timer && event && Math.hypot(event.clientX - startX, event.clientY - startY) > 10) clearTimeout(timer);
      else if (timer && !event) clearTimeout(timer);
      timer = null;
    };
    bubble.addEventListener("contextmenu", contextMenu);
    bubble.addEventListener("pointerdown", pointerDown);
    bubble.addEventListener("pointermove", cancelPress);
    const pointerEnd = () => cancelPress();
    bubble.addEventListener("pointerup", pointerEnd);
    bubble.addEventListener("pointercancel", pointerEnd);
    bubble.addEventListener("pointerleave", pointerEnd);
    return () => {
      cancelPress();
      bubble.removeEventListener("contextmenu", contextMenu);
      bubble.removeEventListener("pointerdown", pointerDown);
      bubble.removeEventListener("pointermove", cancelPress);
      bubble.removeEventListener("pointerup", pointerEnd);
      bubble.removeEventListener("pointercancel", pointerEnd);
      bubble.removeEventListener("pointerleave", pointerEnd);
    };
  }, []);


  async function copyMessage() {
    try { await navigator.clipboard.writeText(content); }
    catch { window.prompt("Copy this message:", content); }
  }

  const selectedContacts = contacts.filter((contact) => selectedContactIds.includes(contact.id));

  return (
    <>
      <button
        type="button"
        aria-label="Open message options"
        title="Message options"
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const margin = 8;
          const width = Math.min(272, window.innerWidth - margin * 2);
          const maxHeight = Math.max(160, Math.min(520, window.innerHeight - margin * 2));
          setMenuPosition({
            top: Math.max(margin, Math.min(rect.bottom + 6, window.innerHeight - Math.min(360, maxHeight) - margin)),
            left: Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin)),
            maxHeight,
          });
          setMenuOpen(true);
        }}
        className="absolute right-1 top-1 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-base leading-none text-slate-600 shadow-sm transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        ⋯
      </button>
      <div ref={menuRef} className="hidden" aria-hidden="true" />
        {menuOpen && menuPosition && typeof document !== "undefined" && createPortal(
          <div ref={menuPanelRef} style={{ position: "fixed", top: menuPosition.top, left: menuPosition.left, maxHeight: menuPosition.maxHeight }} className="z-[1000] w-[min(272px,calc(100vw-16px))] max-w-[calc(100vw-16px)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200/90 bg-white p-2 shadow-[0_18px_55px_rgba(15,23,42,0.22)] ring-1 ring-black/5">

          <div className="border-b border-slate-100 px-3 pb-2 pt-1"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Message options</p></div>
          {canReply && <Link onClick={closeMenu} href={`/messages/${conversationId}?replyTo=${messageId}#composer`} className="flex min-h-10 items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-blue-50"><span className="text-base text-blue-700">↩</span>Reply</Link>}
          <button type="button" onClick={() => { closeMenu(); void copyMessage(); }} className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><span className="text-base text-slate-500">▢</span>Copy message</button>
          {contacts.length > 0 && <button type="button" onClick={() => { closeMenu(); setForwardOpen(true); setForwardQuery(""); setSelectedContactIds([]); }} className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-sm text-blue-700">➦</span>Forward message<span className="ml-auto text-slate-400">›</span></button>}
          <div className="flex items-center gap-1 border-t border-slate-100 px-2 py-2">{["👍","❤️","😂","😮","😢","🙏"].map((emoji) => <form key={emoji} action={toggleConversationMessageReactionAction} onSubmit={closeMenu}><input type="hidden" name="messageId" value={messageId} /><input type="hidden" name="emoji" value={emoji} /><button type="submit" aria-label={"React " + emoji} className="flex h-8 w-8 items-center justify-center rounded-full text-base hover:bg-emerald-50">{emoji}</button></form>)}</div>
          {isAnnouncement && canEditAnnouncement && <button type="button" onClick={() => { closeMenu(); setEditOpen(true); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Edit announcement</button>}
          {isAnnouncement && editHistory.length > 0 && <a href={`#announcement-history-${messageId}`} onClick={closeMenu} className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">View edit history ({editHistory.length})</a>}
          <form action={hideConversationMessageAction} onSubmit={closeMenu} className="border-t border-slate-100 pt-1">
            <input type="hidden" name="messageId" value={messageId} />
            <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete for me</button>
          </form>
          {!isAnnouncement && canDeleteForEveryone && <form action={deleteConversationMessageForEveryoneAction} onSubmit={closeMenu} className="border-t border-slate-100 pt-1"><input type="hidden" name="messageId" value={messageId} /><button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete for everyone</button></form>}
          </div>,
          document.body
        )}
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
      {forwardOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/55 p-3 sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForwardOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby={`forward-message-${messageId}`} className="flex max-h-[min(720px,90dvh)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div><h2 id={`forward-message-${messageId}`} className="text-base font-bold text-slate-900">Forward message</h2><p className="mt-0.5 text-xs text-slate-500">Choose a school contact to receive this message.</p></div>
              <button type="button" onClick={() => setForwardOpen(false)} aria-label="Close contacts" className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-500 hover:bg-slate-100">×</button>
            </header>
            <div className="border-b border-slate-100 p-3">
              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100">
                <span className="text-slate-400">⌕</span>
                <input autoFocus type="search" value={forwardQuery} onChange={(event) => setForwardQuery(event.target.value)} placeholder="Search contacts as you type…" aria-label="Search forwarding contacts" className="min-w-0 flex-1 border-0 bg-transparent text-sm !outline-none !ring-0 !shadow-none focus:!border-0 focus:!outline-none focus:!ring-0 focus:!shadow-none focus-visible:!outline-none focus-visible:!ring-0 placeholder:text-slate-400" />
              </label>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {contacts.filter((contact) => (contact.name + " " + contact.role.replaceAll("_", " ")).toLocaleLowerCase().includes(forwardQuery.trim().toLocaleLowerCase())).map((contact) => (
                <button key={contact.id} type="button" onClick={() => setSelectedContactIds((current) => current.includes(contact.id) ? current.filter((id) => id !== contact.id) : [...current, contact.id])} className={`flex min-h-[60px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${selectedContactIds.includes(contact.id) ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50"}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-sm font-bold text-blue-800">{contact.name.slice(0,1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{contact.name}</span><span className="mt-0.5 block text-[11px] text-slate-500">{contact.role.replaceAll("_", " ")}</span></span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${selectedContactIds.includes(contact.id) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-transparent"}`}>✓</span>
                </button>
              ))}
              {!contacts.some((contact) => (contact.name + " " + contact.role.replaceAll("_", " ")).toLocaleLowerCase().includes(forwardQuery.trim().toLocaleLowerCase())) && <p className="px-4 py-10 text-center text-sm text-slate-500">No matching contacts found.</p>}
            </div>
            <footer className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
              <p className="min-w-0 truncate text-xs text-slate-500">{selectedContacts.length ? `${selectedContacts.length} recipient${selectedContacts.length === 1 ? "" : "s"} selected` : "Select one or more contacts"}</p>
              <form action={forwardConversationMessageAction} onSubmit={() => setForwardOpen(false)}>
                <input type="hidden" name="messageId" value={messageId} />
                {selectedContactIds.map((id) => <input key={id} type="hidden" name="receiverIds" value={id} />)}
                <button type="submit" disabled={!selectedContactIds.length} className="min-h-10 rounded-xl bg-blue-700 px-5 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">Forward message</button>
              </form>
            </footer>
          </section>
        </div>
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

    </>
  );
}

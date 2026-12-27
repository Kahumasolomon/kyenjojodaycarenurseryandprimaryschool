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
import { bulkDeleteConversationMessagesAction, clearConversationMessagesAction } from "../message-management-actions";

type PendingAction = "clear" | "hide" | "delete" | null;
type SelectableMessage = { id: string; label: string; preview: string };

export default function ConversationMoreMenu({
  conversationId,
  isAdmin,
  isGroup,
  canManageGroup,
  isSystemManaged,
  currentTitle,
  hasOfficialAnnouncements = false,
  selectableMessages = [],
}: {
  conversationId: string;
  isAdmin: boolean;
  isGroup: boolean;
  canManageGroup: boolean;
  isSystemManaged: boolean;
  currentTitle: string;
  hasOfficialAnnouncements?: boolean;
  selectableMessages?: SelectableMessage[];
}) {
  const [pending, setPending] = useState<PendingAction>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [selectingMessages, setSelectingMessages] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [bulkConfirm, setBulkConfirm] = useState<"selected" | "clear" | null>(null);
  const bulkFormRef = useRef<HTMLFormElement>(null);
  const bulkClearFormRef = useRef<HTMLFormElement>(null);
  const bulkApproved = useRef(false);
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

  function guardBulkSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (bulkApproved.current) { bulkApproved.current = false; return; }
    event.preventDefault();
    setBulkConfirm(event.currentTarget.dataset.kind === "selected" ? "selected" : "clear");
    closeMenu();
  }

  function confirmBulkAction() {
    bulkApproved.current = true;
    const kind = bulkConfirm;
    setBulkConfirm(null);
    if (kind === "selected") bulkFormRef.current?.requestSubmit();
    if (kind === "clear") bulkClearFormRef.current?.requestSubmit();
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
          <div className="my-1 border-t border-slate-100" />
          <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Manage messages</p>
          <button type="button" onClick={() => { setSelectingMessages((value) => !value); setSelectedMessageIds([]); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50">{selectingMessages ? "Close selection" : "Select messages"}</button>
          <form ref={bulkClearFormRef} action={clearConversationMessagesAction} data-kind="clear" onSubmit={guardBulkSubmit}>
            <input type="hidden" name="conversationId" value={conversationId} />
            <button type="submit" disabled={!selectableMessages.length} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40">Clear {isAdmin ? "all messages" : "my messages"}</button>
          </form>
          {selectingMessages && selectableMessages.length > 0 && (
            <form ref={bulkFormRef} action={bulkDeleteConversationMessagesAction} data-kind="selected" onSubmit={guardBulkSubmit} className="mt-1 border-t border-slate-100 pt-2">
              <input type="hidden" name="conversationId" value={conversationId} />
              <label className="flex min-h-9 cursor-pointer items-center gap-2 px-3 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={selectedMessageIds.length === selectableMessages.length} onChange={(event) => setSelectedMessageIds(event.target.checked ? selectableMessages.map((item) => item.id) : [])} className="h-4 w-4 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]" />
                Select all messages <span className="ml-auto text-[10px] font-normal text-slate-500">{selectedMessageIds.length} selected</span>
              </label>
              <div className="max-h-44 overflow-y-auto px-1">
                {selectableMessages.map((item) => <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                  <input type="checkbox" checked={selectedMessageIds.includes(item.id)} onChange={(event) => setSelectedMessageIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-700">{item.label}</span><span className="block truncate text-[10px] text-slate-500">{item.preview}</span></span>
                </label>)}
              </div>
              {selectedMessageIds.map((id) => <input key={id} type="hidden" name="messageIds" value={id} />)}
              <div className="flex items-center justify-between border-t border-slate-100 px-2 pt-2">
                <button type="button" onClick={() => setSelectedMessageIds([])} className="min-h-9 rounded-lg px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-50">Deselect all</button>
                <button type="submit" disabled={!selectedMessageIds.length} className="min-h-9 rounded-lg bg-[#1E40AF] px-3 text-[11px] font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-40">Delete selected</button>
              </div>
            </form>
          )}
          <button type="button" onClick={() => { closeMenu(); setPending("clear"); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Clear chat for me</button>
          <button type="button" onClick={() => { closeMenu(); setPending("hide"); }} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete chat for me</button>
          {isAdmin && !isSystemManaged && !hasOfficialAnnouncements && <button type="button" onClick={() => { closeMenu(); setPending("delete"); }} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">{isGroup ? "Delete group for everyone" : "Delete for everyone"}</button>}
        </div>
      </details>

      {bulkConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBulkConfirm(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="bulk-message-confirm" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="bulk-message-confirm" className="text-base font-bold text-slate-900">{bulkConfirm === "selected" ? "Delete selected messages?" : "Clear this conversation?"}</h2>
            <p className="mt-2 text-sm text-slate-600">{bulkConfirm === "selected" ? "Delete " + selectedMessageIds.length + " selected message(s)? Your account permissions determine which messages can be deleted." : isAdmin ? "This clears all messages in this conversation for everyone." : "This clears messages you sent; other members’ messages remain."}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setBulkConfirm(null)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="button" onClick={confirmBulkAction} className="min-h-10 rounded-lg bg-[#1E40AF] px-4 text-sm font-semibold text-white">Confirm</button>
            </div>
          </section>
        </div>
      )}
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

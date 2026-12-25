"use client";

import { useRef, useState } from "react";
import { bulkDeleteConversationMessagesAction, clearConversationMessagesAction } from "../message-management-actions";

type SelectableMessage = { id: string; label: string; preview: string };

export default function BulkMessageManager({ conversationId, items, isAdmin }: { conversationId: string; items: SelectableMessage[]; isAdmin: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmKind, setConfirmKind] = useState<"selected" | "clear" | null>(null);
  const approved = useRef(false);
  const bulkForm = useRef<HTMLFormElement>(null);
  const clearForm = useRef<HTMLFormElement>(null);
  const allSelected = items.length > 0 && selected.length === items.length;

  function toggleAll(checked: boolean) {
    setSelected(checked ? items.map((item) => item.id) : []);
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((current) => checked ? [...current, id] : current.filter((value) => value !== id));
  }

  function guardSubmit(event: React.FormEvent<HTMLFormElement>, kind: "selected" | "clear") {
    if (approved.current) {
      approved.current = false;
      return;
    }
    event.preventDefault();
    setConfirmKind(kind);
  }

  function confirmDelete() {
    approved.current = true;
    setConfirmKind(null);
    if (confirmKind === "selected") bulkForm.current?.requestSubmit();
    if (confirmKind === "clear") clearForm.current?.requestSubmit();
  }

  if (!items.length) return null;

  return (
    <>
      <details className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-sm">
        <summary className="cursor-pointer list-none px-4 py-3 text-xs font-semibold text-slate-700 marker:hidden">
          <span className="flex items-center justify-between gap-2">
            <span>Message management <span className="ml-1 font-normal text-slate-400">· {items.length} available</span></span>
            <span className="text-emerald-700">Select messages⌄</span>
          </span>
        </summary>
        <form ref={bulkForm} action={bulkDeleteConversationMessagesAction} onSubmit={(event) => guardSubmit(event, "selected")} className="border-t border-slate-100 px-3 py-3 sm:px-4">
          <input type="hidden" name="conversationId" value={conversationId} />
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={allSelected} onChange={(event) => toggleAll(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
              Select all shown
            </label>
            <span className="text-xs text-slate-500">{selected.length} selected</span>
          </div>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-100 p-2">
            {items.map((item) => (
              <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                <input type="checkbox" checked={selected.includes(item.id)} onChange={(event) => toggleOne(item.id, event.target.checked)} className="h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-slate-700">{item.label}</span>
                  <span className="block truncate text-[11px] text-slate-500">{item.preview}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setSelected([])} className="min-h-11 rounded-lg px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100">Clear selection</button>
            <button type="submit" disabled={!selected.length} className="min-h-9 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40">Delete selected ({selected.length})</button>
          </div>
          {selected.map((id) => <input key={id} type="hidden" name="messageIds" value={id} />)}
        </form>
        <form ref={clearForm} action={clearConversationMessagesAction} onSubmit={(event) => guardSubmit(event, "clear")} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-3 sm:px-4">
          <input type="hidden" name="conversationId" value={conversationId} />
          <p className="text-[11px] text-slate-500">{isAdmin ? "Admin: clear the entire conversation." : "Clear only messages you sent; other members’ messages remain."}</p>
          <button type="submit" className="min-h-9 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50">Clear {isAdmin ? "all messages" : "my messages"}</button>
        </form>
      </details>
      {confirmKind && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmKind(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="bulk-delete-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="bulk-delete-title" className="text-base font-bold text-slate-900">{confirmKind === "selected" ? "Delete selected messages?" : "Clear this conversation?"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {confirmKind === "selected"
                ? `Delete ${selected.length} selected message(s) for everyone in this conversation? This cannot be undone.`
                : isAdmin ? "This will remove all messages in this conversation for everyone. This cannot be undone." : "This will remove the messages you sent from this conversation. Other members’ messages will remain."}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmKind(null)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={confirmDelete} className="min-h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700">Confirm delete</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

"use client";

import { useRef, useState } from "react";
import { bulkDeleteConversationMessagesAction, clearConversationMessagesAction } from "../message-management-actions";

type SelectableMessage = { id: string; label: string; preview: string };

export default function BulkMessageManager({ conversationId, items, isAdmin }: { conversationId: string; items: SelectableMessage[]; isAdmin: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [confirmKind, setConfirmKind] = useState<"selected" | "clear" | null>(null);
  const approved = useRef(false);
  const bulkForm = useRef<HTMLFormElement>(null);
  const clearForm = useRef<HTMLFormElement>(null);
  const allSelected = items.length > 0 && selected.length === items.length;

  function guardSubmit(event: React.FormEvent<HTMLFormElement>, kind: "selected" | "clear") {
    if (approved.current) { approved.current = false; return; }
    event.preventDefault();
    setConfirmKind(kind);
  }

  function confirmAction() {
    approved.current = true;
    setConfirmKind(null);
    if (confirmKind === "selected") bulkForm.current?.requestSubmit();
    if (confirmKind === "clear") clearForm.current?.requestSubmit();
  }

  if (!items.length) return null;

  return (
    <div className="relative z-30 flex justify-end px-3 pt-2">
      <details className="relative">
        <summary aria-label="Message management" title="Message management" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#1E40AF] [&::-webkit-details-marker]:hidden">⋮</summary>
        <div className="absolute right-0 top-11 z-40 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Message management</p>
          <button type="button" onClick={() => setSelecting((value) => !value)} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <span className="text-base text-[#1E40AF]">☑</span>{selecting ? "Close message selection" : "Select messages"}
          </button>
          <form ref={clearForm} action={clearConversationMessagesAction} onSubmit={(event) => guardSubmit(event, "clear")}>
            <input type="hidden" name="conversationId" value={conversationId} />
            <button type="submit" className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <span className="text-base">⌫</span>Clear {isAdmin ? "all messages" : "my messages"}
            </button>
          </form>
          {selecting && (
            <form ref={bulkForm} action={bulkDeleteConversationMessagesAction} onSubmit={(event) => guardSubmit(event, "selected")} className="mt-1 border-t border-slate-100 pt-2">
              <input type="hidden" name="conversationId" value={conversationId} />
              <div className="flex items-center justify-between px-3 py-1.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={allSelected} onChange={(event) => setSelected(event.target.checked ? items.map((item) => item.id) : [])} className="h-4 w-4 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]" />
                  Select all shown
                </label>
                <span className="text-[11px] tabular-nums text-slate-500">{selected.length}</span>
              </div>
              <div className="max-h-52 space-y-0.5 overflow-y-auto px-1">
                {items.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                    <input type="checkbox" checked={selected.includes(item.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-700">{item.label}</span><span className="block truncate text-[10px] text-slate-500">{item.preview}</span></span>
                  </label>
                ))}
              </div>
              {selected.map((id) => <input key={id} type="hidden" name="messageIds" value={id} />)}
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-2 pt-2">
                <button type="button" onClick={() => setSelected([])} className="min-h-9 rounded-lg px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-50">Deselect all</button>
                <button type="submit" disabled={!selected.length} className="min-h-9 rounded-lg bg-[#1E40AF] px-3 text-[11px] font-semibold text-white hover:bg-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40">Delete selected</button>
              </div>
            </form>
          )}
        </div>
      </details>
      {confirmKind && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmKind(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="bulk-message-confirm" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="bulk-message-confirm" className="text-base font-bold text-slate-900">{confirmKind === "selected" ? "Delete selected messages?" : "Clear this conversation?"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{confirmKind === "selected" ? `Delete ${selected.length} selected message(s)? Your permissions determine which messages can be deleted.` : isAdmin ? "This will remove all messages in this conversation for everyone." : "This clears messages you sent; other members’ messages remain."}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmKind(null)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="button" onClick={confirmAction} className="min-h-10 rounded-lg bg-[#1E40AF] px-4 text-sm font-semibold text-white">Confirm</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

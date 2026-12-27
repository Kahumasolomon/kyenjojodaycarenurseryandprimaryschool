"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { bulkManageConversationsAction } from "./actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function ConversationBulkSelection({ children, count }: { children: ReactNode; count: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [selectedCount, setSelectedCount] = useState(0);
  const [confirmOperation, setConfirmOperation] = useState<"archive" | "remove" | null>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => { const nextCount = Array.from(root.querySelectorAll<HTMLInputElement>('input[data-conversation-select="true"]')).filter((input) => input.checked).length; setSelectedCount(nextCount); setSelecting(nextCount > 0); };
    root.addEventListener("conversation-selection-change", update);
    return () => root.removeEventListener("conversation-selection-change", update);
  }, []);
  function checkboxes() {
    return Array.from(rootRef.current?.querySelectorAll<HTMLInputElement>('input[data-conversation-select="true"]') ?? []);
  }
  function updateSelectionCount() {
    const nextCount = checkboxes().filter((input) => input.checked).length;
    setSelectedCount(nextCount);
    setSelecting(nextCount > 0);
  }
  function toggleAll(checked: boolean) {
    checkboxes().forEach((input) => { input.checked = checked; });
    updateSelectionCount();
  }
  async function apply(operation: "archive" | "remove") {
    const ids = checkboxes().filter((input) => input.checked).map((input) => input.value);
    if (!ids.length) return;
    const data = new FormData();
    ids.forEach((id) => data.append("conversationIds", id));
    data.set("operation", operation);
    await bulkManageConversationsAction(data);
    setSelectedCount(0);
    setSelecting(false);
    router.refresh();
  }
  return (
    <div ref={rootRef} data-selecting={selecting ? "true" : "false"}>
      <div className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 ${selecting ? "border-blue-200 bg-blue-50 shadow-sm" : "border-slate-100 bg-slate-50/80"}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { if (selecting) { checkboxes().forEach((input) => { input.checked = false; }); setSelectedCount(0); setSelecting(false); } else { setSelecting(true); } }} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">{selecting ? "Cancel selection" : "Select multiple chats (" + count + ")"}</button>
          {selecting && <span aria-live="polite" className={`rounded-full px-2.5 py-1 text-xs font-bold ${selectedCount ? "bg-[#1E40AF] text-white" : "bg-slate-100 text-slate-500"}`}>{selectedCount} selected</span>}
        </div>
        {selecting && <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => toggleAll(true)} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50">Select all</button>
          {selectedCount > 0 && <>
            <button type="button" onClick={() => void apply("archive")} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">Archive {selectedCount}</button>
            <button type="button" onClick={() => setConfirmOperation("remove")} className="min-h-9 rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white transition hover:bg-rose-800">Delete {selectedCount}</button>
          </>}
        </div>}
      </div>
      <div>
        {children}
      </div>
      <ConfirmationModal isOpen={confirmOperation === "remove"} title={"Remove " + selectedCount + " selected chats?"} message="These conversations will be removed only from your chat list. Other members will keep the group or chat and its message history. If someone sends a new message later, the conversation will appear in your inbox again." confirmLabel="Remove from my inbox" onCancel={() => setConfirmOperation(null)} onConfirm={() => { setConfirmOperation(null); void apply("remove"); }} />
    </div>
  );
}

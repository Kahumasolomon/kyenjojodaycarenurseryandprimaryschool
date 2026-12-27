"use client";

import { ReactNode, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { bulkManageConversationsAction } from "./actions";

export default function ConversationBulkSelection({ children, count }: { children: ReactNode; count: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [selectedCount, setSelectedCount] = useState(0);
  function checkboxes() {
    return Array.from(rootRef.current?.querySelectorAll<HTMLInputElement>('input[data-conversation-select="true"]') ?? []);
  }
  function toggleAll(checked: boolean) {
    checkboxes().forEach((input) => { input.checked = checked; });
    setSelectedCount(checked ? checkboxes().length : 0);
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
          <button type="button" onClick={() => { setSelecting((value) => !value); toggleAll(false); }} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">{selecting ? "Cancel selection" : "Select multiple chats (" + count + ")"}</button>
          {selecting && <span className="text-xs text-slate-500">{selectedCount} selected</span>}
        </div>
        {selecting && <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => toggleAll(true)} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50">Select all</button>
          <button type="button" disabled={!selectedCount} onClick={() => void apply("archive")} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40">Archive selected</button>
          <button type="button" disabled={!selectedCount} onClick={() => { if (window.confirm("Remove the selected conversations from your chat list only? Other members and their chat history will not be affected.")) void apply("remove"); }} className="min-h-9 rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white disabled:opacity-40">Remove selected</button>
        </div>}
      </div>
      <div onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.dataset.conversationSelect === "true") {
          setSelectedCount(checkboxes().filter((input) => input.checked).length);
        }
      }}>
        {children}
      </div>
      <style jsx>{`
        [data-conversation-select="true"] { display: none; }
        [data-selecting="true"] [data-conversation-select="true"] { display: block; }
      `}</style>
    </div>
  );
}

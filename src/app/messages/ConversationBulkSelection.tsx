"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { bulkManageConversationsAction } from "./actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

export default function ConversationBulkSelection({ children, count }: { children: ReactNode; count: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [selectedCount, setSelectedCount] = useState(0);
  const [confirmOperation, setConfirmOperation] = useState<"archive" | "remove" | null>(null);

  const checkboxes = useCallback(() => Array.from(
    rootRef.current?.querySelectorAll<HTMLInputElement>('input[data-conversation-select="true"]') ?? []
  ), []);

  const updateSelectionCount = useCallback(() => {
    const nextCount = checkboxes().filter((input) => input.checked).length;
    setSelectedCount(nextCount);
    setSelecting(nextCount > 0);
  }, [checkboxes]);

  const selectRow = useCallback((row: HTMLElement | null) => {
    if (!row) return;
    const checkbox = row.querySelector<HTMLInputElement>('input[data-conversation-select="true"]');
    if (!checkbox) return;
    checkbox.checked = true;
    checkbox.dispatchEvent(new CustomEvent("conversation-selection-change", { bubbles: true }));
    setSelectedCount(checkboxes().filter((input) => input.checked).length);
    setSelecting(true);
  }, [checkboxes]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => updateSelectionCount();
    root.addEventListener("conversation-selection-change", update);
    return () => root.removeEventListener("conversation-selection-change", update);
  }, [updateSelectionCount]);

  function clearLongPress() {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  }

  async function apply(operation: "archive" | "remove") {
    const ids = checkboxes().filter((input) => input.checked).map((input) => input.value);
    if (!ids.length) return;
    const data = new FormData();
    ids.forEach((id) => data.append("conversationIds", id));
    data.set("operation", operation);
    await bulkManageConversationsAction(data);
    checkboxes().forEach((input) => { input.checked = false; });
    setSelectedCount(0);
    setSelecting(false);
    router.refresh();
  }

  return (
    <div
      ref={rootRef}
      data-selecting={selecting ? "true" : "false"}
      onContextMenu={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("button, a, input, select, textarea, summary")) return;
        const row = target.closest<HTMLElement>("[data-conversation-row]");
        if (!row) return;
        event.preventDefault();
        selectRow(row);
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== "touch") return;
        const target = event.target as HTMLElement;
        if (target.closest("button, a, input, select, textarea, summary")) return;
        const row = target.closest<HTMLElement>("[data-conversation-row]");
        if (!row) return;
        clearLongPress();
        longPressTimer.current = setTimeout(() => {
          suppressClick.current = true;
          selectRow(row);
        }, 550);
      }}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      }}
    >
      <style>{'[data-selecting="false"] [data-conversation-select="true"]{display:none!important;}'}</style>
      <div className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5 ${selecting ? "border-blue-200 bg-blue-50 shadow-sm" : "border-slate-100 bg-slate-50/80"}`}>
        <div className="flex items-center gap-2">
          {selecting ? (
            <>
              <button type="button" onClick={() => {
                checkboxes().forEach((input) => { input.checked = false; });
                setSelectedCount(0);
                setSelecting(false);
              }} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel selection</button>
              <span aria-live="polite" className="rounded-full bg-[#1E40AF] px-2.5 py-1 text-xs font-bold text-white">{selectedCount} selected</span>
            </>
          ) : (
            <p className="text-[11px] text-slate-400">Right-click a chat or press and hold a group to select it</p>
          )}
        </div>
        {selecting && <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => {
            checkboxes().forEach((input) => { input.checked = true; });
            updateSelectionCount();
          }} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50">Select all</button>
          {selectedCount > 0 && <>
            <button type="button" onClick={() => void apply("archive")} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">Archive {selectedCount}</button>
            <button type="button" onClick={() => setConfirmOperation("remove")} className="min-h-9 rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white transition hover:bg-rose-800">Delete {selectedCount}</button>
          </>}
        </div>}
      </div>
      <div>{children}</div>
      <ConfirmationModal isOpen={confirmOperation === "remove"} title={"Remove " + selectedCount + " selected chats?"} message="These conversations will be removed only from your chat list. Other members will keep the group or chat and its message history. If someone sends a new message later, the conversation will appear in your inbox again." confirmLabel="Remove from my inbox" onCancel={() => setConfirmOperation(null)} onConfirm={() => { setConfirmOperation(null); void apply("remove"); }} />
    </div>
  );
}

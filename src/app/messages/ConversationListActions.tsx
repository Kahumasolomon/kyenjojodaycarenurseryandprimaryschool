"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { updateConversationPreferenceAction } from "./actions";

export default function ConversationListActions({
  conversationId,
  isPinned,
  isMuted,
  isArchived,
}: {
  conversationId: string;
  isPinned: boolean;
  isMuted: boolean;
  isArchived: boolean;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; maxHeight: number } | null>(null);

  function close() {
    menuRef.current?.removeAttribute("open");
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const place = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const margin = 12;
      const width = Math.min(240, window.innerWidth - margin * 2);
      const maxHeight = Math.max(180, Math.min(420, window.innerHeight - margin * 2));
      const estimatedHeight = Math.min(190, maxHeight);
      const roomBelow = window.innerHeight - rect.bottom - margin;
      const top = roomBelow >= estimatedHeight || roomBelow >= rect.top - margin
        ? Math.min(rect.bottom + 6, window.innerHeight - estimatedHeight - margin)
        : Math.max(margin, rect.top - estimatedHeight - 6);
      const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin));
      setPosition({ top, left, maxHeight });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [menuOpen]);

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!menuRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) close();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <>
      <details ref={menuRef} className="relative shrink-0" onToggle={() => setMenuOpen(Boolean(menuRef.current?.open))}>
        <summary ref={triggerRef as React.RefObject<HTMLOptionElement>} aria-label="Conversation options" title="Conversation options" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
        </summary>
      </details>
      {menuOpen && position && typeof document !== "undefined" && createPortal(
        <div ref={panelRef} style={{ position: "fixed", top: position.top, left: position.left, maxHeight: position.maxHeight }} className="z-[1000] min-w-52 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_55px_rgba(15,23,42,0.22)] ring-1 ring-black/5">
          <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="pin" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isPinned ? "Unpin chat" : "Pin chat"}</button></form>
          <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="mute" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isMuted ? "Unmute notifications" : "Mute notifications"}</button></form>
          <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="archive" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isArchived ? "Restore from archive" : "Archive chat"}</button></form>
        </div>,
        document.body
      )}
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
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
  useEffect(() => {
    const closeOtherMenus = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        menuRef.current?.removeAttribute("open");
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") menuRef.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", closeOtherMenus);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOtherMenus);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);
  const close = () => menuRef.current?.removeAttribute("open");
  return (
    <details ref={menuRef} name="conversation-list-actions" className="relative shrink-0">
      <summary aria-label="Conversation options" title="Conversation options" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
      </summary>
      <div className="absolute right-0 top-9 z-40 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
        <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="pin" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isPinned ? "Unpin chat" : "Pin chat"}</button></form>
        <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="mute" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isMuted ? "Unmute notifications" : "Mute notifications"}</button></form>
        <form action={updateConversationPreferenceAction}><input type="hidden" name="conversationId" value={conversationId}/><button onClick={close} name="preference" value="archive" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isArchived ? "Restore from archive" : "Archive chat"}</button></form>
      </div>
    </details>
  );
}

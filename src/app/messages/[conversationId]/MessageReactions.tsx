"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toggleConversationMessageReactionAction } from "../actions";

type Reaction = { userId: string; emoji: string };

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export default function MessageReactions({
  messageId,
  reactions,
  currentUserId,
}: {
  messageId: string;
  reactions: Reaction[];
  currentUserId: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerPosition, setPickerPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const counts = EMOJIS.map((emoji) => ({
    emoji,
    count: reactions.filter((reaction) => reaction.emoji === emoji).length,
    selected: reactions.some((reaction) => reaction.emoji === emoji && reaction.userId === currentUserId),
  })).filter((reaction) => reaction.count > 0);

  useEffect(() => {
    if (!pickerOpen) return;
    const placePicker = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(264, window.innerWidth - 16);
      const height = 56;
      const left = Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 8));
      const above = rect.top - height - 8;
      const top = above >= 8 ? above : Math.min(rect.bottom + 8, window.innerHeight - height - 8);
      setPickerPosition({ top, left });
    };
    const dismissOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!triggerRef.current?.contains(event.target) && !pickerRef.current?.contains(event.target)) setPickerOpen(false);
    };
    const dismissOnScroll = () => setPickerOpen(false);
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickerOpen(false);
    };
    placePicker();
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    window.addEventListener("scroll", dismissOnScroll, true);
    window.addEventListener("resize", placePicker);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
      window.removeEventListener("scroll", dismissOnScroll, true);
      window.removeEventListener("resize", placePicker);
    };
  }, [pickerOpen]);

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {counts.map((reaction) => (
        <form key={reaction.emoji} action={toggleConversationMessageReactionAction}>
          <input type="hidden" name="messageId" value={messageId} />
          <input type="hidden" name="emoji" value={reaction.emoji} />
          <button
            type="submit"
            aria-label={`${reaction.emoji} reaction, ${reaction.count} total`}
            aria-pressed={reaction.selected}
            className={`rounded-full border px-2 py-1 text-xs transition ${reaction.selected ? "border-blue-300 bg-blue-50" : "border-slate-200 bg-white/90 hover:bg-slate-50"}`}
          >
            {reaction.emoji} {reaction.count}
          </button>
        </form>
      ))}
      <button
        ref={triggerRef}
        type="button"
        aria-label="React to message"
        aria-expanded={pickerOpen}
        onClick={() => setPickerOpen((open) => !open)}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white/90 text-sm text-slate-500 hover:bg-slate-50"
      >☺</button>
      {pickerOpen && pickerPosition && typeof document !== "undefined" && createPortal(
        <div
          ref={pickerRef}
          style={{ position: "fixed", top: pickerPosition.top, left: pickerPosition.left }}
          className="z-[1100] grid w-[min(264px,calc(100vw-16px))] grid-cols-6 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          {EMOJIS.map((emoji) => (
            <form key={emoji} action={toggleConversationMessageReactionAction}>
              <input type="hidden" name="messageId" value={messageId} />
              <input type="hidden" name="emoji" value={emoji} />
              <button type="submit" aria-label={`React ${emoji}`} className="flex h-9 w-full items-center justify-center rounded-xl text-lg hover:bg-slate-100">{emoji}</button>
            </form>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

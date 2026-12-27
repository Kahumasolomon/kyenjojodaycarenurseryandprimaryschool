"use client";

import { useEffect, useState } from "react";
import MessageAttachmentComposer from "./MessageAttachmentComposer";

const emojis = ["😀", "😂", "😊", "😍", "🥰", "😢", "😮", "🙏", "👍", "❤️", "🎉", "👏", "🤝", "📚", "🏫", "🌟"];

export default function MessageTextInput({ conversationId, replyToId, sendError, sent }: { conversationId: string; replyToId?: string | null; sendError?: string; sent?: boolean }) {
  const [content, setContent] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [failedMessage, setFailedMessage] = useState("");
  const draftKey = "school-message-draft:" + conversationId;

  useEffect(() => {
    try {
      if (sent) {
        window.sessionStorage.removeItem(draftKey);
        setFailedMessage("");
        setContent("");
        return;
      }
      if (sendError === "failed") {
        const saved = window.sessionStorage.getItem(draftKey) || "";
        window.sessionStorage.removeItem(draftKey);
        if (saved) {
          setContent("");
          setFailedMessage(saved);
        }
      }
    } catch {
      // Storage may be unavailable; the composer remains usable.
    }
  }, [draftKey, sendError, sent]);

  function updateContent(value: string) {
    setContent(value);
    try {
      if (value) window.sessionStorage.setItem(draftKey, value);
      else window.sessionStorage.removeItem(draftKey);
    } catch {
      // Storage may be unavailable; the composer remains usable.
    }
  }

  function retryFailedMessage() {
    const retry = failedMessage;
    setFailedMessage("");
    updateContent(retry);
    window.setTimeout(() => {
      const form = document.getElementById("composer") as HTMLFormElement | null;
      form?.requestSubmit();
    }, 0);
  }
  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-1">
      <div className="relative shrink-0">
        <button type="button" aria-label="Open emoji picker" title="Emoji" onClick={() => setEmojiOpen((value) => !value)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-[#1E40AF]">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg>
        </button>
        {emojiOpen && <div className="absolute bottom-12 left-0 z-50 grid w-56 grid-cols-4 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          {emojis.map((emoji) => <button key={emoji} type="button" onClick={() => { updateContent(content + emoji); setEmojiOpen(false); }} className="flex h-10 w-10 items-center justify-center rounded-lg text-xl hover:bg-blue-50">{emoji}</button>)}
        </div>}
      </div>
      <textarea
        name="content"
        required
        maxLength={4000}
        rows={1}
        value={content}
        onChange={(event) => updateContent(event.target.value)}
        aria-label="Write a message"
        placeholder="Message"
        className="min-h-9 max-h-28 min-w-0 flex-1 resize-y border-0 bg-transparent px-1 py-2 text-sm text-slate-800 shadow-none outline-none placeholder:text-slate-500 focus:border-0 focus:outline-none focus:ring-0"
      />
      <MessageAttachmentComposer compact conversationId={conversationId} replyToId={replyToId} hasText={Boolean(content.trim())} />
      {failedMessage && (
        <div className="absolute bottom-full left-0 right-0 z-20 mb-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 shadow-sm">
          <span className="min-w-0 flex-1 text-[11px] text-amber-900"><strong>Not sent.</strong> Your message was saved for retry.</span>
          <button type="button" onClick={retryFailedMessage} className="shrink-0 rounded-full bg-[#1E40AF] px-3 py-1.5 text-[11px] font-semibold text-white">Retry</button>
          <button type="button" onClick={() => setFailedMessage("")} aria-label="Dismiss failed message" className="shrink-0 px-1 text-base text-slate-500">×</button>
        </div>
      )}
    </div>
  );
}

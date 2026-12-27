"use client";

import { useState } from "react";
import MessageAttachmentComposer from "./MessageAttachmentComposer";

const emojis = ["😀", "😂", "😊", "😍", "🥰", "😢", "😮", "🙏", "👍", "❤️", "🎉", "👏", "🤝", "📚", "🏫", "🌟"];

export default function MessageTextInput({ conversationId, replyToId }: { conversationId: string; replyToId?: string | null }) {
  const [content, setContent] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  return (
    <>
      <div className="relative shrink-0">
        <button type="button" aria-label="Open emoji picker" title="Emoji" onClick={() => setEmojiOpen((value) => !value)} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-[#1E40AF]">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg>
        </button>
        {emojiOpen && <div className="absolute bottom-12 left-0 z-50 grid w-56 grid-cols-4 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          {emojis.map((emoji) => <button key={emoji} type="button" onClick={() => { setContent((value) => value + emoji); setEmojiOpen(false); }} className="flex h-10 w-10 items-center justify-center rounded-lg text-xl hover:bg-blue-50">{emoji}</button>)}
        </div>}
      </div>
      <textarea
        name="content"
        required
        maxLength={4000}
        rows={1}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        aria-label="Write a message"
        placeholder="Message"
        className="min-h-9 max-h-28 min-w-0 flex-1 resize-y border-0 bg-transparent px-1 py-2 text-sm text-slate-800 shadow-none outline-none placeholder:text-slate-500 focus:border-0 focus:outline-none focus:ring-0"
      />
      <MessageAttachmentComposer compact conversationId={conversationId} replyToId={replyToId} hasText={Boolean(content.trim())} />
    </>
  );
}

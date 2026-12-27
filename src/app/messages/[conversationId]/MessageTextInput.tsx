"use client";

import { useState } from "react";
import MessageAttachmentComposer from "./MessageAttachmentComposer";

export default function MessageTextInput({ conversationId, replyToId }: { conversationId: string; replyToId?: string | null }) {
  const [content, setContent] = useState("");
  return (
    <>
      <button type="button" aria-label="Insert smile emoji" title="Emoji" onClick={() => setContent((value) => value + "🙂")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg text-slate-500 hover:bg-slate-100">☺</button>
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

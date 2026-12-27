"use client";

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
  const counts = EMOJIS.map((emoji) => ({
    emoji,
    count: reactions.filter((reaction) => reaction.emoji === emoji).length,
    selected: reactions.some((reaction) => reaction.emoji === emoji && reaction.userId === currentUserId),
  })).filter((reaction) => reaction.count > 0);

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
      <details className="relative">
        <summary aria-label="React to message" title="React to message" className="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-full border border-slate-200 bg-white/90 text-sm text-slate-500 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">☺</summary>
        <div className="absolute bottom-8 left-0 z-30 flex gap-1 rounded-full border border-slate-200 bg-white p-1.5 shadow-lg">
          {EMOJIS.map((emoji) => (
            <form key={emoji} action={toggleConversationMessageReactionAction}>
              <input type="hidden" name="messageId" value={messageId} />
              <input type="hidden" name="emoji" value={emoji} />
              <button type="submit" aria-label={`React ${emoji}`} className="flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-slate-100">{emoji}</button>
            </form>
          ))}
        </div>
      </details>
    </div>
  );
}

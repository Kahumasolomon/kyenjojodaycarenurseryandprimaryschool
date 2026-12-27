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
  return (
    <details className="relative shrink-0">
      <summary aria-label="Conversation options" title="Conversation options" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-lg text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">⋮</summary>
      <div className="absolute right-0 top-9 z-30 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
        <form action={updateConversationPreferenceAction}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <button name="preference" value="pin" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isPinned ? "Unpin chat" : "Pin chat"}</button>
        </form>
        <form action={updateConversationPreferenceAction}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <button name="preference" value="mute" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isMuted ? "Unmute notifications" : "Mute notifications"}</button>
        </form>
        <form action={updateConversationPreferenceAction}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <button name="preference" value="archive" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">{isArchived ? "Restore from archive" : "Archive chat"}</button>
        </form>
      </div>
    </details>
  );
}

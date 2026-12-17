"use client";

import Link from "next/link";
import {
  clearConversationForMeAction,
  deleteConversationForEveryoneAction,
  hideConversationForMeAction,
} from "../actions";

export default function ConversationMoreMenu({ conversationId, isAdmin }: { conversationId: string; isAdmin: boolean }) {
  return (
    <details className="relative shrink-0">
      <summary className="flex min-h-9 cursor-pointer list-none items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        More
      </summary>
      <div className="absolute right-0 top-11 z-30 min-w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
        <Link href="/messages" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">All chats</Link>
        <Link href="/messages?view=contacts" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Contacts</Link>
        <Link href="/messages?view=groups" className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Groups</Link>
        <div className="my-1 border-t border-slate-100" />
        <form action={clearConversationForMeAction} onSubmit={(event) => {
          if (!window.confirm("Clear the messages from your view only? Other participants will keep their messages.")) event.preventDefault();
        }}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">Clear chat for me</button>
        </form>
        <form action={hideConversationForMeAction} onSubmit={(event) => {
          if (!window.confirm("Remove this conversation from your chat list? Other participants will not be affected.")) event.preventDefault();
        }}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">Delete chat for me</button>
        </form>
        {isAdmin && (
          <form action={deleteConversationForEveryoneAction} onSubmit={(event) => {
            if (!window.confirm("Permanently delete this conversation and its messages for EVERYONE? This cannot be undone.")) event.preventDefault();
          }} className="border-t border-slate-100 pt-1">
            <input type="hidden" name="conversationId" value={conversationId} />
            <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete for everyone (Admin)</button>
          </form>
        )}
      </div>
    </details>
  );
}

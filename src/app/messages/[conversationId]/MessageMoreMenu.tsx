"use client";

import { useState } from "react";
import Link from "next/link";
import {
  deleteConversationMessageForEveryoneAction,
  forwardConversationMessageAction,
  hideConversationMessageAction,
} from "../actions";

type Contact = { id: string; name: string; role: string };

export default function MessageMoreMenu({
  messageId,
  conversationId,
  content,
  canReply,
  isAdmin,
  contacts,
}: {
  messageId: string;
  conversationId: string;
  content: string;
  canReply: boolean;
  isAdmin: boolean;
  contacts: Contact[];
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      window.prompt("Copy this message:", content);
    }
  }

  return (
    <details className="relative">
      <summary className="flex min-h-8 cursor-pointer list-none items-center rounded-lg px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 [&::-webkit-details-marker]:hidden">
        More
      </summary>
      <div className="absolute right-0 top-full z-30 mt-1 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
        {canReply && (
          <Link
            href={`/messages/${conversationId}?replyTo=${messageId}#composer`}
            className="block min-h-10 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-emerald-50"
          >
            ↩ Reply
          </Link>
        )}
        <button type="button" onClick={() => void copyMessage()} className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50">
          Copy message
        </button>
        {contacts.length > 0 && (
          <form action={forwardConversationMessageAction} className="border-t border-slate-100 px-2 py-2">
            <input type="hidden" name="messageId" value={messageId} />
            <label className="mb-1 block px-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Forward to contact</label>
            <select name="receiverId" required defaultValue="" className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700">
              <option value="" disabled>Select contact…</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>{contact.name} · {contact.role.replace("_", " ")}</option>
              ))}
            </select>
            <button type="submit" className="mt-2 min-h-9 w-full rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">Forward</button>
          </form>
        )}
        <form action={hideConversationMessageAction} className="border-t border-slate-100 pt-1">
          <input type="hidden" name="messageId" value={messageId} />
          <button type="submit" className="block min-h-10 w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50">
            Delete for me
          </button>
        </form>
        {isAdmin && (
          <button type="button" onClick={() => setConfirmDelete(true)} className="block min-h-10 w-full rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">
            Delete for everyone
          </button>
        )}
      </div>
      {confirmDelete && isAdmin && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="delete-message-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="delete-message-title" className="text-lg font-bold text-slate-900">Delete this message for everyone?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">The message will be removed from every participant's conversation. This cannot be undone.</p>
            <form action={deleteConversationMessageForEveryoneAction} className="mt-5 flex justify-end gap-2">
              <input type="hidden" name="messageId" value={messageId} />
              <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="min-h-10 rounded-lg bg-rose-700 px-4 text-xs font-semibold text-white hover:bg-rose-800">Delete message</button>
            </form>
          </section>
        </div>
      )}
    </details>
  );
}

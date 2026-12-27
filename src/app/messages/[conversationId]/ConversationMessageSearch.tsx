"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function ConversationMessageSearch({ conversationId, initialQuery = "" }: { conversationId: string; initialQuery?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  useEffect(() => setValue(initialQuery), [initialQuery]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = value.trim();
      startTransition(() => router.replace("/messages/" + conversationId + (query ? "?messageQ=" + encodeURIComponent(query) : ""), { scroll: false }));
    }, 100);
    return () => window.clearTimeout(timer);
  }, [value, conversationId, router]);
  return (
    <label className="flex min-h-9 w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
      <span className="text-slate-400">⌕</span>
      <input type="search" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search this conversation…" aria-label="Search this conversation" className="min-w-0 flex-1 bg-transparent text-xs outline-none" />
      {pending && <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />}
      {value && <button type="button" aria-label="Clear search" onClick={() => setValue("")} className="text-slate-400 hover:text-slate-700">×</button>}
    </label>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function LiveMessageSearch({ view, initialQuery = "", conversationId }: { view: string; initialQuery?: string; conversationId?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  useEffect(() => setValue(initialQuery), [initialQuery]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (view) params.set("view", view);
      if (value.trim()) params.set("q", value.trim());
      if (conversationId) params.set("conversationId", conversationId);
      const query = params.toString();
      startTransition(() => router.replace("/messages" + (query ? "?" + query : ""), { scroll: false }));
    }, 110);
    return () => window.clearTimeout(timer);
  }, [value, view, conversationId, router]);
  return (
    <label className="flex min-h-10 w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-[#1E40AF] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 sm:w-72">
      <span aria-hidden="true" className="text-base text-slate-400">⌕</span>
      <input type="search" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search as you type…" aria-label="Search messages, contacts and groups" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
      {pending && <span aria-label="Searching" className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />}
      {value && <button type="button" onClick={() => setValue("")} aria-label="Clear search" className="rounded-full px-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700">×</button>}
    </label>
  );
}

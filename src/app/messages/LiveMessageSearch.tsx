"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Props = {
  view: string;
  initialQuery: string;
  conversationId?: string;
};

export default function LiveMessageSearch({ view, initialQuery, conversationId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setValue(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (view === "chats") params.delete("view");
      else params.set("view", view);
      if (value.trim()) params.set("q", value.trim());
      else params.delete("q");
      if (conversationId) params.set("conversationId", conversationId);
      else params.delete("conversationId");
      const query = params.toString();
      startTransition(() => router.replace(query ? pathname + "?" + query : pathname, { scroll: false }));
    }, 100);
    return () => window.clearTimeout(timer);
  }, [value, view, conversationId, pathname, router, searchParams]);

  return (
    <label className="relative block w-full sm:w-[min(100%,360px)]">
      <span className="sr-only">{view === "concerns" ? "Search tickets by ticket number, subject, description or parent" : "Search messages, people and files"}</span>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={view === "concerns" ? "Search tickets, subjects or parents…" : "Search messages, people and files"}
        aria-label={view === "concerns" ? "Search tickets, subjects or parents" : "Search messages, people and files"}
        className="min-h-11 w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-10 text-sm text-slate-800 outline-none transition focus:border-transparent focus:bg-white focus:ring-0"
      />
      {pending && <span aria-label="Searching" className="absolute right-9 top-1/2 h-3 w-3 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />}
      {value && <button type="button" onClick={() => setValue("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-1 text-lg leading-none text-slate-400 hover:text-slate-700">×</button>}
    </label>
  );
}

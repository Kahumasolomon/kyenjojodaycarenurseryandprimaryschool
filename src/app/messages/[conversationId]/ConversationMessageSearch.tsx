"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Props = { conversationId: string; initialQuery: string };

export default function ConversationMessageSearch({ conversationId, initialQuery }: Props) {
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
      if (value.trim()) params.set("messageQ", value.trim());
      else params.delete("messageQ");
      const query = params.toString();
      startTransition(() => router.replace(query ? pathname + "?" + query : "/messages/" + conversationId, { scroll: false }));
    }, 100);
    return () => window.clearTimeout(timer);
  }, [value, conversationId, pathname, router, searchParams]);

  return (
    <label className="relative block w-full">
      <span className="sr-only">Search messages in this conversation</span>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search in this conversation"
        aria-label="Search messages in this conversation"
        className="min-h-10 w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-10 text-sm text-slate-800 outline-none transition focus:border-transparent focus:ring-0"
      />
      {pending && <span aria-label="Searching" className="absolute right-9 top-1/2 h-3 w-3 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />}
      {value && <button type="button" onClick={() => setValue("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-1 text-lg leading-none text-slate-400 hover:text-slate-700">×</button>}
    </label>
  );
}

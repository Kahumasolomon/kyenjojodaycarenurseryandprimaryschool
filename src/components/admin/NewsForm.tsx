"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { NewsState } from "@/app/admin/news/actions";

type Props = {
  action: (prev: NewsState, fd: FormData) => Promise<NewsState>;
  initial: {
    id?: string;
    title: string;
    summary: string;
    body: string;
    publishedAt: string;
    isPlaceholder: boolean;
  };
};

export default function NewsForm({ action, initial }: Props) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/news");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <label htmlFor="news-title" className="block text-sm font-medium">Title</label>
        <input
          id="news-title"
          name="title"
          defaultValue={initial.title}
          required
          maxLength={200}
          className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 px-3 py-2 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div>
        <label htmlFor="news-summary" className="block text-sm font-medium">Summary</label>
        <textarea
          id="news-summary"
          name="summary"
          defaultValue={initial.summary}
          required
          maxLength={500}
          rows={3}
          className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div>
        <label htmlFor="news-body" className="block text-sm font-medium">Body (optional)</label>
        <textarea
          id="news-body"
          name="body"
          defaultValue={initial.body}
          rows={8}
          className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div>
        <label htmlFor="news-published-at" className="block text-sm font-medium">Published date &amp; time</label>
        <input
          id="news-published-at"
          type="datetime-local"
          name="publishedAt"
          defaultValue={initial.publishedAt}
          required
          className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 px-3 py-2 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="isPlaceholder" defaultChecked={initial.isPlaceholder} className="h-5 w-5 rounded border-gray-300 text-primary focus:ring-primary" />
        Mark as placeholder (shows a &quot;to be updated&quot; badge publicly)
      </label>
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button
        type="submit"
        className="min-h-11 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        Save
      </button>
    </form>
  );
}

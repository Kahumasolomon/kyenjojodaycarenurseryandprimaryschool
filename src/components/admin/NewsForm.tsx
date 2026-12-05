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
        <label className="block text-sm font-medium">Title</label>
        <input
          name="title"
          defaultValue={initial.title}
          required
          maxLength={200}
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label className="block text-sm font-medium">Summary</label>
        <textarea
          name="summary"
          defaultValue={initial.summary}
          required
          maxLength={500}
          rows={3}
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label className="block text-sm font-medium">Body (optional)</label>
        <textarea
          name="body"
          defaultValue={initial.body}
          rows={8}
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label className="block text-sm font-medium">Published date & time</label>
        <input
          type="datetime-local"
          name="publishedAt"
          defaultValue={initial.publishedAt}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isPlaceholder" defaultChecked={initial.isPlaceholder} />
        Mark as placeholder (shows a &quot;to be updated&quot; badge publicly)
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
      >
        Save
      </button>
    </form>
  );
}
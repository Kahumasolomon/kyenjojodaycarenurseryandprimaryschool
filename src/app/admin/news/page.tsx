import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteNewsAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export default async function NewsListPage({
  searchParams,
}: {
  searchParams: { saved?: string };
}) {
  await requireAdmin();
  const items = await prisma.newsItem.findMany({
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div>
      {searchParams.saved === "1" && (
        <p className="mb-3 rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          Saved.
        </p>
      )}
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">News & Events</h1>
        <Link
          href="/admin/news/new"
          className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Add news
        </Link>
      </div>
      {items.length === 0 && (
        <p className="mt-4 text-sm text-gray-600">No news items yet.</p>
      )}
      <ul className="mt-4 divide-y divide-gray-200 rounded border border-gray-200 bg-white">
        {items.map((n) => (
          <li key={n.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-primary">{n.title}</p>
              <p className="text-xs text-gray-600">
                {n.publishedAt.toISOString().slice(0, 16).replace("T", " ")}
                {n.isPlaceholder && (
                  <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] uppercase text-accent-dark">
                    Placeholder
                  </span>
                )}
              </p>
            </div>
            <Link
              href={`/admin/news/${n.id}/edit`}
              className="text-xs text-primary underline"
            >
              Edit
            </Link>
            <ConfirmSubmitButton action={deleteNewsAction} fields={{ id: n.id }} title={`Delete “${n.title}”?`} message="This news post or event will be permanently removed from the school website." confirmLabel="Delete post" />
          </li>
        ))}
      </ul>
    </div>
  );
}
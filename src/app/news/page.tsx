import Link from "next/link";
import { prisma } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const [news, settings] = await Promise.all([\n    prisma.newsItem.findMany({ orderBy: { publishedAt: "desc" } }),\n    getPublicSettings(),\n  ]);
  return (
    <main id="main">
      <PageHeader title="News & Events" description={`Stay updated with the latest happenings at ${settings.school_name}.`} />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        {news.length === 0 ? <p className="text-sm text-gray-600">No news items yet.</p> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {news.map((n) => (
              <article key={n.id} className="flex flex-col rounded-lg border border-primary/20 bg-white p-5 shadow-sm">
                <p className="text-[10px] uppercase tracking-wide text-accent-dark">{n.publishedAt.toLocaleDateString("en-GB")}</p>
                <h2 className="mt-1 break-words text-lg font-semibold text-primary">{n.title}</h2>
                <p className="mt-2 flex-1 text-sm text-gray-700 line-clamp-3">{n.summary}</p>
                <Link href={`/news/${n.id}`} className="mt-4 text-xs font-semibold text-primary underline">Read more</Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
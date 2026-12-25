import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function NewsArticlePage({ params }: { params: { id: string } }) {
  const article = await prisma.newsItem.findUnique({ where: { id: params.id } });
  if (!article) notFound();

  return (
    <main id="main">
      <section className="bg-primary text-white">
        <div className="mx-auto w-full max-w-4xl min-w-0 px-3 py-8 sm:px-4 sm:py-12">
          <Link href="/news" className="text-xs text-accent-light hover:underline">&larr; Back to News</Link>
          <h1 className="mt-4 break-words font-serif text-3xl font-bold sm:text-4xl">{article.title}</h1>
          <p className="mt-2 text-sm text-white/80">{article.publishedAt.toLocaleDateString("en-GB", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
      </section>
      <article className="mx-auto w-full max-w-4xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        <p className="text-lg font-medium text-gray-800 mb-6">{article.summary}</p>
        {article.body ? (
          <div className="prose max-w-none text-gray-700 whitespace-pre-wrap">{article.body}</div>
        ) : (
          <p className="text-sm text-gray-500 italic">Full details not provided.</p>
        )}
      </article>
    </main>
  );
}
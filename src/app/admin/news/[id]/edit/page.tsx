import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { updateNewsAction } from "../../actions";
import NewsForm from "@/components/admin/NewsForm";

export default async function EditNewsPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const item = await prisma.newsItem.findUnique({ where: { id: params.id } });
  if (!item) notFound();

  const local = new Date(
    item.publishedAt.getTime() - item.publishedAt.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 px-3 py-5 sm:px-6 sm:py-8">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Edit news item</h1>
      <NewsForm
        action={updateNewsAction}
        initial={{
          id: item.id,
          title: item.title,
          summary: item.summary,
          body: item.body ?? "",
          publishedAt: local,
          isPlaceholder: item.isPlaceholder,
        }}
      />
    </div>
  );
}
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
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Edit news item</h1>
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
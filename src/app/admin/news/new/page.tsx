import { requireAdmin } from "@/lib/session";
import { createNewsAction } from "../actions";
import NewsForm from "@/components/admin/NewsForm";

export default async function NewNewsPage() {
  await requireAdmin();
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Add news item</h1>
      <NewsForm
        action={createNewsAction}
        initial={{ title: "", summary: "", body: "", publishedAt: local, isPlaceholder: false }}
      />
    </div>
  );
}
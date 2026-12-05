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
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Add news item</h1>
      <NewsForm
        action={createNewsAction}
        initial={{ title: "", summary: "", body: "", publishedAt: local, isPlaceholder: false }}
      />
    </div>
  );
}
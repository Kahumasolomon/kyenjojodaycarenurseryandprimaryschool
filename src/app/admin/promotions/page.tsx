import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import PromotionClient from "./PromotionClient";

export const dynamic = "force-dynamic";

export default async function PromotionsPage({
  searchParams,
}: {
  searchParams: { class?: string; success?: string };
}) {
  await requireAdmin();
  const currentClass = searchParams.class || "P1";

  const learners = await prisma.learnerProfile.findMany({
    where: { classLevel: currentClass, status: "ACTIVE" },
    orderBy: { firstName: "asc" }
  });

  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-primary">Bulk Promotions</h1>
        <p className="text-sm text-gray-500 mt-1">Promote learners to the next class at the end of the year.</p>
      </div>

      {searchParams.success && (
        <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-lg text-sm font-semibold">
          Learners promoted successfully!
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-gray-200">
        <label className="block text-sm font-bold text-gray-700 mb-2">Select Current Class</label>
        <div className="flex flex-wrap gap-2">
          {classes.map(c => (
            <a key={c} href={`/admin/promotions?class=${c}`} className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${currentClass === c ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              {c}
            </a>
          ))}
        </div>
      </div>

      <PromotionClient learners={learners} currentClass={currentClass} />
    </div>
  );
}
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import CollectorForm from "@/components/admin/CollectorForm";
import { createCollectorAction, deleteCollectorAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

export default async function CollectorsPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });
  const collectors = await prisma.collector.findMany({
    include: { learners: { include: { learner: true } } },
    orderBy: { name: "asc" }
  });

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <h1 className="font-serif text-2xl font-bold text-primary">Safe Child Collection</h1>
      
      <CollectorForm action={createCollectorAction} learners={learners} />

      <div className="bg-white rounded border border-gray-200">
        <div className="bg-gray-50 px-4 py-2 font-semibold border-b">Registered Collectors</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600 border-b">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Relationship</th>
              <th className="px-4 py-3">Authorized For</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {collectors.map(c => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-primary">{c.name}</td>
                <td className="px-4 py-3 text-gray-600">{c.relationship || "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {c.learners.map(lc => (
                      <span key={lc.learnerId} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">
                        {lc.learner.firstName} {lc.learner.lastName}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <ConfirmSubmitButton action={deleteCollectorAction} fields={{ id: c.id }} title={`Remove ${c.name} as an authorized collector?`} message="This person will no longer be listed as an authorized child collector. Review the linked learners before confirming." confirmLabel="Remove collector" />
                </td>
              </tr>
            ))}
            {collectors.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No collectors registered yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import CollectorForm from "@/components/admin/CollectorForm";
import CollectorList from "@/components/admin/CollectorList";
import SelfDepartureManager from "@/components/admin/SelfDepartureManager";
import { createCollectorAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function CollectorsPage() {
  await requireAdmin();
  const collectors = await prisma.collector.findMany({
    include: {
      learners: {
        include: {
          learner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNo: true,
              classLevel: true,
              stream: true,
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-3 py-4 sm:space-y-8 sm:px-5 sm:py-6">
      <div>
        <h1 className="break-words font-serif text-2xl font-bold text-primary">Safe Child Collection</h1>
        <p className="mt-1 text-sm text-gray-500">Manage authorised collectors and learners permitted to go home alone.</p>
      </div>

      <SelfDepartureManager />

      <CollectorForm action={createCollectorAction} />

      <CollectorList collectors={collectors} />
    </div>
  );
}

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import Link from "next/link";
import FeeStructureClient from "./FeeStructureClient";

export const dynamic = "force-dynamic";

export default async function FeeSettingsPage() {
  await requireAdmin();
  
  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });
  
  const structures = await prisma.feeStructure.findMany({ 
    include: { academicYear: true },
    orderBy: [{ classLevel: "asc" }, { term: "asc" }]
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Standard Fee Structure</h1>
          <p className="text-sm text-gray-500">Set the base fees for each class and term.</p>
        </div>
        <Link href="/admin/finance" className="text-sm font-semibold text-primary hover:underline">&larr; Back to Finance</Link>
      </div>

      <FeeStructureClient initialStructures={structures} years={years} />
    </div>
  );
}
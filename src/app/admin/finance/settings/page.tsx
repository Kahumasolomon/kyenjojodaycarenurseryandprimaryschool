import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import Link from "next/link";
import FeeStructureClient from "./FeeStructureClient";

export const dynamic = "force-dynamic";

export default async function FeeSettingsPage() {
  await requireAdmin();
  
  const [years, terms] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { name: "desc" } }),
    prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] }),
  ]);
  
  const structures = await prisma.feeStructure.findMany({ 
    include: { academicYear: true }
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Standard Fee Structure</h1>
          <p className="text-sm text-gray-500">Set the base fees for each class and term.</p>
        </div>
        <Link href="/admin/finance" className="text-sm font-semibold text-primary hover:underline bg-white px-4 py-2 rounded-md shadow-sm border border-gray-200">
          &larr; Back to Finance
        </Link>
      </div>

      <FeeStructureClient initialStructures={structures} years={years} terms={terms} />
    </div>
  );
}
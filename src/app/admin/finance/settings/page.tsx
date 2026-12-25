import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import Link from "next/link";
import FeeStructureClient from "./FeeStructureClient";

export const dynamic = "force-dynamic";

export default async function FeeSettingsPage() {
  await requireAdmin();
  
  const terms = await prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] });
  
  const structures = await prisma.feeStructure.findMany({ 
    include: { academicYear: true }
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-3 py-4 sm:space-y-6 sm:px-5 sm:py-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="break-words font-serif text-2xl font-bold text-primary">Standard Fee Structure</h1>
          <p className="text-sm text-gray-500">Set the base fees for each class and term.</p>
        </div>
        <Link href="/admin/finance" className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-primary shadow-sm hover:underline sm:w-auto">
          &larr; Back to Finance
        </Link>
      </div>

      <FeeStructureClient initialStructures={structures} terms={terms} />
    </div>
  );
}
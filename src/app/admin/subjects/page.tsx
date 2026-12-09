import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import Link from "next/link";
import DefaultSubjectsButton from "@/components/DefaultSubjectsButton";
import SubjectAllocationClient from "@/components/admin/SubjectAllocationClient";

export const dynamic = "force-dynamic";

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: { class?: string };
}) {
  await requireAdmin();
  
  const currentClass = searchParams.class || "P1";
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  // Fetch all subjects
  const subjects = await prisma.subject.findMany({ 
    orderBy: { name: "asc" },
    select: { id: true, name: true } 
  });

  // Fetch subjects currently assigned to this class
  const assigned = await prisma.classSubject.findMany({
    where: { classLevel: currentClass },
    select: { subjectId: true }
  });
  const assignedIds = assigned.map(a => a.subjectId);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Subject Management</h1>
          <p className="text-sm text-gray-500 mt-1">Assign subjects to specific classes.</p>
        </div>
        <div className="flex gap-2">
          <DefaultSubjectsButton />
          <Link href="/admin/exams" className="rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm">
            Add Subject Manually
          </Link>
        </div>
      </div>

      <SubjectAllocationClient 
        classes={classes} 
        subjects={subjects} 
        currentClass={currentClass} 
        assignedIds={assignedIds} 
      />
    </div>
  );
}
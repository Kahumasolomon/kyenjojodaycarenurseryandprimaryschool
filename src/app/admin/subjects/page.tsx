import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import SubjectAllocationClient from "@/components/admin/SubjectAllocationClient";

export const dynamic = "force-dynamic";

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: { class?: string };
}) {
  await requireAdmin();
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];
  const currentClass = classes.includes(searchParams.class || "") ? searchParams.class! : "P1";

  const [subjects, assigned] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.classSubject.findMany({
      where: { classLevel: currentClass },
      select: { subjectId: true },
    }),
  ]);

  return (
    <main className="w-full px-3 py-4 sm:px-6 sm:py-6">
      <SubjectAllocationClient
        classes={classes}
        subjects={subjects}
        currentClass={currentClass}
        assignedIds={assigned.map(item => item.subjectId)}
      />
    </main>
  );
}

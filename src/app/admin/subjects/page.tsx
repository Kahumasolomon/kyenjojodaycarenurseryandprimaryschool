import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import SubjectAllocationClient from "@/components/admin/SubjectAllocationClient";
import DefaultSubjectsButton from "@/components/admin/DefaultSubjectsButton";

export const dynamic = "force-dynamic";

export default async function SubjectAllocationPage() {
  await requireAdmin();

  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
  const allocations = await prisma.classSubject.findMany();
  
  // Fetch marks to calculate top performing subjects
  const marks = await prisma.mark.findMany({
    include: {
      subject: true,
      learner: true
    }
  });

  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Subject Allocation</h1>
          <p className="text-sm text-gray-500 mt-1">Select which subjects are taught in each class and view performance insights.</p>
        </div>
        {subjects.length < 5 && <DefaultSubjectsButton />}
      </div>

      <SubjectAllocationClient 
        subjects={subjects} 
        allocations={allocations} 
        classes={classes} 
        allMarks={marks}
      />
    </div>
  );
}
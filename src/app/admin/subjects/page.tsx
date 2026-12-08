import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import SubjectAllocationClient from "@/components/admin/SubjectAllocationClient";

// Ensure the page always fetches fresh data from the database
export const dynamic = "force-dynamic";

export default async function SubjectAllocationPage() {
  await requireAdmin();

  // Fetch the master list of subjects
  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
  
  // Fetch all existing allocations (which subject is in which class)
  const allocations = await prisma.classSubject.findMany();

  // Define the classes available in the school
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-primary">Subject Allocation</h1>
        <p className="text-sm text-gray-500 mt-1">Select which subjects are taught in each class.</p>
      </div>

      <SubjectAllocationClient 
        subjects={subjects} 
        allocations={allocations} 
        classes={classes} 
      />
    </div>
  );
}
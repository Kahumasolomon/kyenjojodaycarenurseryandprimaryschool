import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { saveClassSubjectsAction } from "./actions";
import Link from "next/link";
import DefaultSubjectsButton from "@/components/DefaultSubjectsButton";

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
  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });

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

      {/* Class Selector */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <label className="block text-sm font-bold text-gray-700 mb-2">Select Class</label>
        <div className="flex flex-wrap gap-2">
          {classes.map(c => (
            <Link 
              key={c} 
              href={`/admin/subjects?class=${c}`} 
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${currentClass === c ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {c}
            </Link>
          ))}
        </div>
      </div>

      {/* Subject Checkboxes */}
      <form action={saveClassSubjectsAction} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <input type="hidden" name="classLevel" value={currentClass} />
        
        <h2 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b">
          Subjects for {currentClass}
        </h2>

        {subjects.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-gray-500 mb-2">No subjects have been created yet.</p>
            <p className="text-xs text-gray-400">Click "Load Standard Subjects" at the top to get started quickly.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">
              {subjects.map(sub => (
                <label key={sub.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition">
                  <input 
                    type="checkbox" 
                    name="subjectIds" 
                    value={sub.id}
                    defaultChecked={assignedIds.includes(sub.id)}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                  <span className="font-semibold text-gray-800 text-sm">{sub.name}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end pt-4 border-t">
              <button type="submit" className="bg-gray-900 text-white px-6 py-2.5 rounded-md font-bold hover:bg-black transition shadow-sm">
                Save Subjects for {currentClass}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
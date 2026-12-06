import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteLearnerAction, createLearnerLoginAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function LearnersListPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ 
    orderBy: { firstName: "asc" },
    include: { user: true }
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h1 className="font-serif text-2xl font-bold text-primary">Learner Records</h1>
        <div className="flex flex-wrap gap-2">
          {/* UPDATED PRINT BUTTON */}
          <Link 
            href="/admin/learners/print" 
            target="_blank" 
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Print Blank Form
          </Link>
          
          <Link 
            href="/admin/learners/new" 
            className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition"
          >
            Admit Learner
          </Link>
        </div>
      </div>
      
      {/* SCROLLABLE TABLE CONTAINER FOR MOBILE */}
      <div className="overflow-x-auto rounded border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Photo</th>
              <th className="px-4 py-3">Adm No</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Login Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {learners.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2">
                  {l.photoUrl ? (
                    <img src={l.photoUrl} alt="Photo" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-[10px] text-gray-500">
                      No Img
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 font-medium text-primary">{l.admissionNo}</td>
                <td className="px-4 py-3">{l.firstName} {l.lastName}</td>
                <td className="px-4 py-3">{l.classLevel} {l.stream}</td>
                <td className="px-4 py-3">
                  {l.user ? (
                    <span className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-1 rounded">
                      {l.user.email}
                    </span>
                  ) : (
                    <form action={createLearnerLoginAction} className="flex gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      <input name="email" type="email" placeholder="Email" required className="w-32 rounded border px-2 py-1 text-xs" />
                      <input name="password" type="text" placeholder="Pass" required className="w-20 rounded border px-2 py-1 text-xs" />
                      <button type="submit" className="bg-gray-800 text-white text-xs px-2 py-1 rounded hover:bg-gray-700 transition">
                        Create
                      </button>
                    </form>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-3">
                  <Link href={`/admin/learners/${l.id}/id-card`} className="text-xs text-indigo-600 underline font-semibold hover:text-indigo-800">
                    ID Card
                  </Link>
                  <Link href={`/reports/${l.id}`} className="text-xs text-blue-600 underline font-semibold hover:text-blue-800">
                    Report
                  </Link>
                  <form action={deleteLearnerAction} className="inline">
                    <input type="hidden" name="id" value={l.id} />
                    <button type="submit" className="text-xs text-red-600 underline hover:text-red-800">
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {learners.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No learners admitted yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
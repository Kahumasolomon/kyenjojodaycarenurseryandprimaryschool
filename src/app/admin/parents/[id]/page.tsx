import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { updateParentAction } from "../edit-actions";

export const dynamic = "force-dynamic";

export default async function EditParentPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const guardian = await prisma.guardianProfile.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true, status: true } },
      learners: { select: { learnerId: true } },
    },
  });
  if (!guardian?.user) notFound();

  const learners = await prisma.learnerProfile.findMany({
    orderBy: [{ classLevel: "asc" }, { firstName: "asc" }],
    select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true },
  });
  const selected = new Set(guardian.learners.map((link) => link.learnerId));

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <Link href="/admin/parents" className="inline-flex min-h-10 items-center text-sm font-medium text-primary hover:underline">← Back to parent accounts</Link>
      <h1 className="mb-2 mt-4 break-words font-serif text-2xl font-bold text-primary">Edit Parent Account</h1>
      <p className="mb-5 text-sm leading-relaxed text-gray-600">Update contact details, account access and the learners linked to this parent.</p>
      <form action={updateParentAction} className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <input type="hidden" name="guardianId" value={guardian.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Parent / Guardian Name
            <input name="name" required defaultValue={guardian.user.name} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">Email (Login)
            <input name="email" type="email" required defaultValue={guardian.user.email} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">Phone Number
            <input name="phone" type="tel" defaultValue={guardian.phone || ""} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">Relationship to Learner
            <input name="relationship" defaultValue={guardian.relationship || ""} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">Account Status
            <select name="status" defaultValue={guardian.user.status} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2">
              <option value="ACTIVE">Active — can sign in</option>
              <option value="INACTIVE">Inactive — sign-in blocked</option>
            </select>
          </label>
        </div>
        <fieldset className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <legend className="px-1 text-sm font-semibold text-gray-800">Reset parent password (optional)</legend>
          <label className="block text-sm font-medium">Temporary password
            <input name="temporaryPassword" type="password" autoComplete="new-password" minLength={8} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2" />
          </label>
          <p className="text-xs text-gray-600">Leave blank to keep the current password. If set, the parent will be signed out of all devices and must use this temporary password to sign in. Share it with the parent privately.</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-800">Linked learners</legend>
          <p className="text-xs text-gray-500">Tick each child who should appear in this parent's portal. Unchecked learners will be unlinked.</p>
          <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2">
            {learners.map((learner) => (
              <label key={learner.id} className="flex min-h-11 min-w-0 items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-gray-50">
                <input type="checkbox" name="learnerIds" value={learner.id} defaultChecked={selected.has(learner.id)} className="h-4 w-4 rounded border-gray-300" />
                <span className="min-w-0 break-words"><span className="block break-words font-medium">{learner.firstName} {learner.lastName}</span><span className="text-xs text-gray-500">Adm: {learner.admissionNo} · {learner.classLevel}{learner.stream ? " · " + learner.stream : ""}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto">Save Parent Changes</button>
      </form>
    </div>
  );
}

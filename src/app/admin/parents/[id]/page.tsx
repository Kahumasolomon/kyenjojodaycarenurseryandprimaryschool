import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { updateParentAction } from "../edit-actions";
import LearnerMultiSelect from "@/components/admin/LearnerMultiSelect";
import PasswordInput from "@/components/shared/PasswordInput";
import LocationFields from "@/components/shared/LocationFields";

export const dynamic = "force-dynamic";

export default async function EditParentPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const guardian = await prisma.guardianProfile.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true, status: true, country: true, region: true, district: true, county: true, subcounty: true, parish: true, village: true } },
      learners: { include: { learner: { select: {
        id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true,
      } } } },
    },
  });
  if (!guardian?.user) notFound();
  const selectedLearners = guardian.learners.map((link) => link.learner);

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <Link href="/admin/parents" className="inline-flex min-h-10 items-center text-sm font-medium text-primary hover:underline">← Back to parent accounts</Link>
      <h1 className="mb-2 mt-4 break-words font-serif text-2xl font-bold text-primary">Edit Parent Account</h1>
      <p className="mb-5 text-sm leading-relaxed text-gray-600">Review registration details, approve, deactivate or soft-delete login access, and manage linked learners. Soft deletion preserves learner links and historical school records.</p>
      <form action={updateParentAction} className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <input type="hidden" name="guardianId" value={guardian.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Parent / Guardian Name
            <input name="name" required defaultValue={guardian.user.name} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium">Email (Login)
            <input name="email" type="email" required defaultValue={guardian.user.email} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium">Phone Number
            <input name="phone" type="tel" defaultValue={guardian.phone || ""} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium">Relationship to Learner
            <input name="relationship" defaultValue={guardian.relationship || ""} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium sm:col-span-2">Account Status
            <select name="status" defaultValue={guardian.user.status} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2">
              <option value="PENDING">Pending review — sign-in blocked</option><option value="ACTIVE">Active — can sign in</option><option value="INACTIVE">Inactive — sign-in blocked</option><option value="DELETED">Deleted login — records retained</option>
            </select></label>
        </div>
        <section className="space-y-3 rounded-lg border border-gray-200 p-3"><h2 className="text-sm font-semibold text-gray-800">Home location (optional)</h2><LocationFields idPrefix="edit-parent-location" initialValue={{country: guardian.user.country || "Uganda", region: guardian.user.region || "", district: guardian.user.district || "", county: guardian.user.county || "", subcounty: guardian.user.subcounty || "", parish: guardian.user.parish || "", village: guardian.user.village || ""}} /></section>
        <fieldset className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <legend className="px-1 text-sm font-semibold text-gray-800">Reset parent password (optional)</legend>
          <label className="block text-sm font-medium">Temporary password
            <PasswordInput name="temporaryPassword" autoComplete="new-password" minLength={8} className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2" /></label>
          <p className="text-xs text-gray-600">Leave blank to keep the current password. If set, the parent will be signed out of all devices and must use this temporary password to sign in. Share it with the parent privately.</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-800">Linked learners</legend>
          <p className="text-xs text-gray-500">Current links are shown above. Search to add learners or remove a selected learner.</p>
          <LearnerMultiSelect selectedLearners={selectedLearners} />
        </fieldset>
        <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto">Save Parent Changes</button>
      </form>
    </div>
  );
}

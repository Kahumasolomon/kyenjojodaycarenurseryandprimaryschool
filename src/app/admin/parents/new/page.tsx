import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { createParentAction } from "../actions";
import ParentForm from "@/components/admin/ParentForm";

export default async function NewParentPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Add Parent Account</h1>
      <ParentForm action={createParentAction} learners={learners} />
    </div>
  );
}
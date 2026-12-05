import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { createParentAction } from "../actions";
import ParentForm from "@/components/admin/ParentForm";

export default async function NewParentPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Add Parent Account</h1>
      <ParentForm action={createParentAction} learners={learners} />
    </div>
  );
}
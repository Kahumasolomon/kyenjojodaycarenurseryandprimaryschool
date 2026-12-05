import { requireAdmin } from "@/lib/session";
import { createLearnerAction } from "../actions";
import LearnerForm from "@/components/admin/LearnerForm";

export default async function NewLearnerPage() {
  await requireAdmin();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Admit New Learner</h1>
      <LearnerForm action={createLearnerAction} />
    </div>
  );
}
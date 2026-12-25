import { requireAdmin } from "@/lib/session";
import { createTeacherAction } from "../actions";
import TeacherForm from "@/components/admin/TeacherForm";

export default async function NewTeacherPage() {
  await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-4 break-words font-serif text-2xl font-bold text-primary">Add Teacher Account</h1>
      <TeacherForm action={createTeacherAction} />
    </div>
  );
}
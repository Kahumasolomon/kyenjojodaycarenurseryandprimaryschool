import { requireAdmin } from "@/lib/session";
import { createTeacherAction } from "../actions";
import TeacherForm from "@/components/admin/TeacherForm";

export default async function NewTeacherPage() {
  await requireAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Add Teacher Account</h1>
      <TeacherForm action={createTeacherAction} />
    </div>
  );
}
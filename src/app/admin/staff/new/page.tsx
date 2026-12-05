import { requireAdmin } from "@/lib/session";
import { createStaffAction } from "../actions";
import StaffForm from "@/components/admin/StaffForm";

export default async function NewStaffPage() {
  await requireAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-serif text-2xl font-bold text-primary">Add Staff / Prefect</h1>
      <StaffForm action={createStaffAction} initial={{ category: "TEACHER", name: "", title: "", bio: "", isPlaceholder: false, photoPath: null }} />
    </div>
  );
}
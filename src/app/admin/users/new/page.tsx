import { requireAdmin } from "@/lib/session";
import { createStaffAction } from "../actions";
import StaffUserForm from "@/components/admin/StaffUserForm";
import Link from "next/link";

export default async function NewUserPage() {
  await requireAdmin();

  return (
    <div className="max-w-md mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Create Staff User</h1>
          <p className="text-sm text-gray-500 mt-1">Create an account for a Bursar, Admin, Teacher, Gatekeeper, or Other Staff member.</p>
        </div>
        <Link href="/admin/users" className="text-sm font-semibold text-primary hover:underline">
          &larr; Back
        </Link>
      </div>
      
      <StaffUserForm action={createStaffAction} />
    </div>
  );
}
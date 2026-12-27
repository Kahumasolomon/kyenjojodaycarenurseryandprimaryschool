import { requireAdmin } from "@/lib/session";
import { createStaffAction } from "../actions";
import StaffUserForm from "@/components/admin/StaffUserForm";
import Link from "next/link";

export default async function NewUserPage() {
  await requireAdmin();

  return (
    <div className="mx-auto w-full max-w-md px-3 py-4 sm:px-5 sm:py-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="break-words font-serif text-2xl font-bold text-primary">Create Staff User</h1>
          <p className="text-sm text-gray-500 mt-1">Create an account for a Bursar, Admin, Teacher, Gatekeeper, Other Staff member, or a restricted Sub-Admin helper.</p>
        </div>
        <Link href="/admin/users" className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:underline">
          &larr; Back
        </Link>
      </div>
      
      <StaffUserForm action={createStaffAction} />
    </div>
  );
}
"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { StaffState } from "@/app/admin/users/actions";
import PasswordInput from "@/components/shared/PasswordInput";
import LocationFields from "@/components/shared/LocationFields";

export default function StaffUserForm({ action }: { action: (prev: StaffState, fd: FormData) => Promise<StaffState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/users");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-6">
      <div>
        <label htmlFor="staff-user-name" className="mb-1 block text-sm font-semibold">Full Name</label>
        <input id="staff-user-name" name="name" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <label htmlFor="staff-user-email" className="mb-1 block text-sm font-semibold">Email Address</label>
        <input id="staff-user-email" name="email" type="email" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <label htmlFor="staff-user-password" className="mb-1 block text-sm font-semibold">Password</label>
        <PasswordInput id="staff-user-password" name="password" autoComplete="new-password" required minLength={8} className="w-full rounded border p-2.5 text-sm" />
      </div>
      <div>
        <label htmlFor="staff-user-role" className="mb-1 block text-sm font-semibold">Role</label>
        <select id="staff-user-role" name="role" required className="w-full rounded border p-2.5 text-sm">
          <option value="">Select Role...</option>
          <option value="BURSAR">Bursar (Finance)</option>
          <option value="ADMIN">Administrator</option>
          <option value="TEACHER">Teacher</option>
          <option value="GATEKEEPER">Gatekeeper</option>
          <option value="OTHER_STAFF">Other Staff · Messages only</option>
          <option value="SUB_ADMIN">Sub-Admin · Messages only, permissions assigned by Admin</option>
        </select>
      </div>

      <section className="space-y-3 rounded-lg border border-gray-200 p-3"><h2 className="text-sm font-semibold text-gray-800">Home location (optional)</h2><LocationFields idPrefix="staff-location" /></section>
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-xl bg-gray-900 px-4 py-2.5 font-bold text-white transition hover:bg-black">
        Create Account
      </button>
    </form>
  );
}
"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { StaffState } from "@/app/admin/users/actions";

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
    <form action={formAction} className="space-y-4 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      <div>
        <label className="block text-sm font-medium mb-1">Full Name</label>
        <input name="name" required className="w-full rounded border p-2.5 text-sm" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Email Address</label>
        <input name="email" type="email" required className="w-full rounded border p-2.5 text-sm" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Password</label>
        <input name="password" type="password" autoComplete="new-password" required minLength={6} className="w-full rounded border p-2.5 text-sm" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Role</label>
        <select name="role" required className="w-full rounded border p-2.5 text-sm">
          <option value="">Select Role...</option>
          <option value="BURSAR">Bursar (Finance)</option>
          <option value="ADMIN">Administrator</option>
          <option value="TEACHER">Teacher</option>
          <option value="GATEKEEPER">Gatekeeper</option>
          <option value="OTHER_STAFF">Other Staff · Messages only</option>
        </select>
      </div>

      {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
      <button type="submit" className="w-full bg-gray-900 text-white px-4 py-2.5 rounded font-bold hover:bg-black transition">
        Create Account
      </button>
    </form>
  );
}
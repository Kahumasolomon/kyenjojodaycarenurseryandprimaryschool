"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { CommunityState } from "@/app/admin/community/actions";

export default function CommunityForm({ action }: { action: (prev: CommunityState, fd: FormData) => Promise<CommunityState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="text-lg font-bold text-primary">Add New Profile</h2>
      
      <div>
        <label className="block text-sm font-medium">Profile Type</label>
        <select name="type" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border p-2 text-sm">
          <option value="PTA">PTA Member</option>
          <option value="PREFECT">Prefect</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">Full Name</label>
        <input name="name" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border p-2 text-sm" />
      </div>

      <div>
        <label className="block text-sm font-medium">Title / Role</label>
        <input name="title" placeholder="e.g. Chairperson, Head Prefect" required className="mt-1 w-full rounded border p-2 text-sm" />
      </div>

      <div>
        <label className="block text-sm font-medium">Short Bio (Optional)</label>
        <textarea name="bio" rows={2} className="mt-1 w-full rounded border p-2 text-sm" />
      </div>

      <div>
        <label className="block text-sm font-medium">Photo (Optional, max 5MB)</label>
        <input name="photo" type="file" accept="image/*" className="mt-2 min-h-11 w-full min-w-0 text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2" />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
        Save Profile
      </button>
    </form>
  );
}
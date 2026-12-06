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
    <form action={formAction} className="space-y-4 bg-white p-4 rounded border border-gray-200">
      <h2 className="text-lg font-bold text-primary">Add New Profile</h2>
      
      <div>
        <label className="block text-sm font-medium">Profile Type</label>
        <select name="type" required className="mt-1 w-full rounded border p-2 text-sm">
          <option value="PTA">PTA Member</option>
          <option value="PREFECT">Prefect</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">Full Name</label>
        <input name="name" required className="mt-1 w-full rounded border p-2 text-sm" />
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
        <input name="photo" type="file" accept="image/*" className="mt-1 w-full text-sm" />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold hover:bg-primary-dark w-full">
        Save Profile
      </button>
    </form>
  );
}
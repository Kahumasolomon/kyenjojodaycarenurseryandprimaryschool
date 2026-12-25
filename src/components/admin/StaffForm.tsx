"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { StaffState } from "@/app/admin/staff/actions";

type Props = {
  action: (prev: StaffState, fd: FormData) => Promise<StaffState>;
  initial: {
    id?: string;
    category: string;
    name: string;
    title: string;
    bio: string;
    isPlaceholder: boolean;
    photoPath: string | null;
  };
};

export default function StaffForm({ action, initial }: Props) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/staff");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-5">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <label className="block text-sm font-medium">Category</label>
        <select name="category" defaultValue={initial.category} className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2">
          <option value="MANAGEMENT">Management</option>
          <option value="TEACHER">Teacher</option>
          <option value="PREFECT">Prefect</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium">Full Name</label>
        <input name="name" defaultValue={initial.name} required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Title / Position</label>
        <input name="title" defaultValue={initial.title} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Biography / Qualifications</label>
        <textarea name="bio" defaultValue={initial.bio} rows={4} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Photo (JPG/PNG max 5MB)</label>
        {initial.photoPath && (
          <div className="mt-2 mb-2">
            <img src={initial.photoPath} alt="Current" className="h-16 w-16 object-cover rounded" />
          </div>
        )}
        <input type="file" name="photo" accept="image/jpeg, image/png, image/webp" className="mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold" />
        <p className="text-xs text-gray-500 mt-1">Leave empty to keep existing photo.</p>
      </div>
      <label className="flex min-h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm">
        <input type="checkbox" name="isPlaceholder" defaultChecked={initial.isPlaceholder} />
        Mark as placeholder
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 sm:w-auto">Save</button>
    </form>
  );
}
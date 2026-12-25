"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { GalleryState } from "@/app/admin/gallery/actions";

export default function GalleryForm({ action }: { action: (prev: GalleryState, fd: FormData) => Promise<GalleryState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/gallery");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-5">
      <div>
        <label className="block text-sm font-medium">Caption</label>
        <input name="caption" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Photo (JPG/PNG max 5MB)</label>
        <input type="file" name="photo" required accept="image/jpeg, image/png, image/webp" className="mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold" />
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 sm:w-auto">Upload Photo</button>
    </form>
  );
}
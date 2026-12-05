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
    <form action={formAction} className="space-y-4">
      <div>
        <label className="block text-sm font-medium">Caption</label>
        <input name="caption" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Photo (JPG/PNG max 5MB)</label>
        <input type="file" name="photo" required accept="image/jpeg, image/png, image/webp" className="mt-1 w-full text-sm" />
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Upload Photo</button>
    </form>
  );
}
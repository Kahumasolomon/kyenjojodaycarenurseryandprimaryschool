"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { GalleryState } from "@/app/admin/gallery/actions";

export default function GalleryForm({ action }: { action: (prev: GalleryState, fd: FormData) => Promise<GalleryState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/gallery");
      router.refresh();
    }
  }, [state?.success, router]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-5">
      <div>
        <label htmlFor="gallery-caption" className="block text-sm font-semibold text-gray-800">Photo caption</label>
        <input id="gallery-caption" name="caption" required maxLength={160} placeholder="e.g. Sports Day 2026" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        <p className="mt-1 text-xs text-gray-500">A short description visitors will see under the photo.</p>
      </div>
      <div>
        <label htmlFor="gallery-photo" className="block text-sm font-semibold text-gray-800">Choose a photo</label>
        <input id="gallery-photo" type="file" name="photo" required accept="image/jpeg, image/png, image/webp" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          setPreviewUrl(file ? URL.createObjectURL(file) : null);
        }} className="mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold" />
        <p className="mt-1 text-xs text-gray-500">JPG, PNG or WebP. Maximum size: 5 MB.</p>
      </div>
      {previewUrl && <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-2">
        <p className="mb-2 text-xs font-semibold text-gray-600">Preview before upload</p>
        <img src={previewUrl} alt="Selected photo preview" className="max-h-72 w-full rounded-lg object-contain" />
      </div>}
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <button type="button" onClick={() => router.push("/admin/gallery")} className="min-h-11 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button>
        <button type="submit" className="min-h-11 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">Upload photo</button>
      </div>
    </form>
  );
}

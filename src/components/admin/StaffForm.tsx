"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { StaffState } from "@/app/admin/staff/actions";
import PhotoCropper from "@/components/shared/PhotoCropper";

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
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [preparedName, setPreparedName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/staff");
      router.refresh();
    }
  }, [state?.success, router]);

  function acceptPrepared(file: File) {
    if (inputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      inputRef.current.files = transfer.files;
    }
    setPreparedName(file.name + " (" + Math.ceil(file.size / 1024) + " KB)");
    setCropFile(null);
  }

  return (
    <>
      {cropFile && <PhotoCropper file={cropFile} maxBytes={200 * 1024} maxDimension={1200} aspectRatio={1} label="staff or prefect photo" onCancel={() => { setCropFile(null); setPreparedName(""); if (inputRef.current) inputRef.current.value = ""; }} onPrepared={acceptPrepared} />}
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
        <div><label className="block text-sm font-medium">Full Name</label><input name="name" defaultValue={initial.name} required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2" /></div>
        <div><label className="block text-sm font-medium">Title / Position</label><input name="title" defaultValue={initial.title} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" /></div>
        <div><label className="block text-sm font-medium">Biography / Qualifications</label><textarea name="bio" defaultValue={initial.bio} rows={4} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" /></div>
        <div>
          <label className="block text-sm font-medium">Photo (maximum 200 KB after compression)</label>
          {initial.photoPath && <div className="mt-2 mb-2"><img src={initial.photoPath} alt="Current" className="h-16 w-16 object-cover rounded" /></div>}
          <input ref={inputRef} type="file" name="photo" accept="image/jpeg, image/png, image/webp" onChange={(event) => { const file = event.currentTarget.files?.[0]; setPreparedName(""); if (file) setCropFile(file); }} className="mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold" />
          {preparedName && <p className="mt-1 text-xs text-emerald-700">Compressed and ready: {preparedName}</p>}
          <p className="text-xs text-gray-500 mt-1">Leave empty to keep existing photo. A new photo replaces the existing one only after the profile is saved successfully.</p>
        </div>
        <label className="flex min-h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm"><input type="checkbox" name="isPlaceholder" defaultChecked={initial.isPlaceholder} />Mark as placeholder</label>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button type="submit" disabled={!!cropFile} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 sm:w-auto">Save</button>
      </form>
    </>
  );
}

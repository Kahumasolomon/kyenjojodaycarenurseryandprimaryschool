"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CommunityState } from "@/app/admin/community/actions";
import PhotoCropper from "@/components/shared/PhotoCropper";

export default function CommunityForm({ action }: { action: (prev: CommunityState, fd: FormData) => Promise<CommunityState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [preparedName, setPreparedName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => { if (state?.success) router.refresh(); }, [state?.success, router]);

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
      {cropFile && <PhotoCropper file={cropFile} maxBytes={200 * 1024} maxDimension={1200} aspectRatio={1} label="PTA or prefect photo" onCancel={() => { setCropFile(null); setPreparedName(""); if (inputRef.current) inputRef.current.value = ""; }} onPrepared={acceptPrepared} />}
      <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
        <h2 className="text-lg font-bold text-primary">Add New Profile</h2>
        <div><label className="block text-sm font-medium">Profile Type</label><select name="type" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border p-2 text-sm"><option value="PTA">PTA Member</option><option value="PREFECT">Prefect</option></select></div>
        <div><label className="block text-sm font-medium">Full Name</label><input name="name" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border p-2 text-sm" /></div>
        <div><label className="block text-sm font-medium">Title / Role</label><input name="title" placeholder="e.g. Chairperson, Head Prefect" required className="mt-1 w-full rounded border p-2 text-sm" /></div>
        <div><label className="block text-sm font-medium">Short Bio (Optional)</label><textarea name="bio" rows={2} className="mt-1 w-full rounded border p-2 text-sm" /></div>
        <div>
          <label className="block text-sm font-medium">Photo (optional, maximum 200 KB after compression)</label>
          <input ref={inputRef} name="photo" type="file" accept="image/jpeg, image/png, image/webp" onChange={(event) => { const file = event.currentTarget.files?.[0]; setPreparedName(""); if (file) setCropFile(file); }} className="mt-2 min-h-11 w-full min-w-0 text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2" />
          {preparedName && <p className="mt-1 text-xs text-emerald-700">Compressed and ready: {preparedName}</p>}
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button type="submit" disabled={!!cropFile} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50">Save Profile</button>
      </form>
    </>
  );
}

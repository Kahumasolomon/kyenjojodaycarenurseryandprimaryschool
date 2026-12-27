"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { saveProfilePhotoAction } from "./actions";

const MAX_BYTES = 100 * 1024;

async function compressPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    let width = bitmap.width;
    let height = bitmap.height;
    const longest = Math.max(width, height);
    if (longest > 900) {
      const scale = 900 / longest;
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare the photo.");
    context.drawImage(bitmap, 0, 0, width, height);

    for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42, 0.32]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_BYTES) return new File([blob], "profile-photo.jpg", { type: "image/jpeg" });
    }
    throw new Error("This image could not be compressed below 100 KB. Choose a smaller photo.");
  } finally {
    bitmap.close();
  }
}

export default function ProfilePhotoManager({ userId, name, currentPhotoUrl }: {
  userId: string; name: string; currentPhotoUrl: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(currentPhotoUrl);

  async function choose(file?: File) {
    if (!file) return;
    setError("");
    try {
      const compressed = await compressPhoto(file);
      if (preview) URL.revokeObjectURL(preview);
      setPreparedFile(compressed);
      setPreview(URL.createObjectURL(compressed));
    } catch (e) {
      setPreparedFile(null);
      setPreview(null);
      setError(e instanceof Error ? e.message : "Photo could not be prepared.");
    }
  }

  async function save() {
    if (!preparedFile || busy) return;
    setBusy(true);
    setError("");
    try {
      const blob = await upload(`profile-photos/${userId}/profile-photo.jpg`, preparedFile, {
        access: "public",
        handleUploadUrl: "/api/profile/photo/upload",
        contentType: "image/jpeg",
      });
      const result = await saveProfilePhotoAction(blob.url);
      if (!result.success) throw new Error(result.error || "Photo could not be saved.");
      setPhotoUrl(blob.url);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      setPreparedFile(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo could not be saved. Your current photo has been kept.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function cancelPreview() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setPreparedFile(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const shownPhoto = preview || photoUrl;
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-slate-900">Profile photo</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Your photo appears beside your messages so other school users can recognise you.</p>
      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 text-2xl font-bold text-slate-600">
          {shownPhoto ? <img src={shownPhoto} alt={preview ? "New profile photo preview" : name} className="h-full w-full object-cover" /> : initials}
        </div>
        <div className="w-full min-w-0">
          <label htmlFor="profile-photo-file" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">Choose or take a photo</label>
          <input ref={inputRef} id="profile-photo-file" type="file" accept="image/*" capture="user" className="sr-only" disabled={busy} onChange={(event) => choose(event.target.files?.[0])} />
          <p className="mt-2 text-xs text-slate-500">JPEG image, automatically compressed to 100 KB or less. On supported phones, you can use the front camera.</p>
          {preview && <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy} className="min-h-11 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white disabled:opacity-60">{busy ? "Saving photo…" : "Save new photo"}</button>
            <button type="button" onClick={cancelPreview} disabled={busy} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700">Retake / cancel</button>
          </div>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        </div>
      </div>
    </section>
  );
}

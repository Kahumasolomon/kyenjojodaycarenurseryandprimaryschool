"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { saveProfilePhotoAction } from "./actions";
import PhotoCropper from "@/components/shared/PhotoCropper";

export default function ProfilePhotoManager({ userId, name, currentPhotoUrl }: {
  userId: string; name: string; currentPhotoUrl: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [photoUrl, setPhotoUrl] = useState(currentPhotoUrl);

  function choose(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    setPreparedFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setCropFile(file);
  }

  function acceptPrepared(file: File) {
    setPreparedFile(file);
    setPreview(URL.createObjectURL(file));
    setCropFile(null);
  }

  async function save() {
    if (!preparedFile || busy) return;
    setBusy(true);
    setProgress(0);
    setStage("Uploading photo");
    setError("");
    try {
      const blob = await upload(`profile-photos/${userId}/profile-photo.jpg`, preparedFile, {
        access: "public",
        handleUploadUrl: "/api/profile/photo/upload",
        contentType: "image/jpeg",
        onUploadProgress: (event) => setProgress(Math.round(event.percentage)),
      });
      setStage("Saving photo");
      const result = await saveProfilePhotoAction(blob.url);
      if (!result.success) throw new Error(result.error || "Photo could not be saved.");
      setPhotoUrl(blob.url);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      setPreparedFile(null);
      setStage("Complete");
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo could not be saved. Your current photo has been kept.");
      setStage("Upload failed — your current photo is unchanged");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function cancelPreview() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setPreparedFile(null);
    setCropFile(null);
    setError("");
    setStage("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const shownPhoto = preview || photoUrl;
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      {cropFile && <PhotoCropper file={cropFile} maxBytes={100 * 1024} maxDimension={900} aspectRatio={1} label="profile photo" onCancel={() => setCropFile(null)} onPrepared={acceptPrepared} />}
      <h2 className="text-base font-bold text-slate-900">Profile photo</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">Your photo appears beside your messages so other school users can recognise you.</p>
      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 text-2xl font-bold text-slate-600">
          {shownPhoto ? <img src={shownPhoto} alt={preview ? "New profile photo preview" : name} className="h-full w-full object-cover" /> : initials}
        </div>
        <div className="w-full min-w-0">
          <label htmlFor="profile-photo-file" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">Choose or take a photo</label>
          <input ref={inputRef} id="profile-photo-file" type="file" accept="image/*" capture="user" className="sr-only" disabled={busy} onChange={(event) => choose(event.target.files?.[0])} />
          <p className="mt-2 text-xs text-slate-500">Adjust and crop before upload. The final JPEG is compressed to 100 KB or less.</p>
          {preview && <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy} className="min-h-11 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white disabled:opacity-60">{busy ? "Saving photo…" : "Save new photo"}</button>
            <button type="button" onClick={cancelPreview} disabled={busy} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700">Choose another</button>
          </div>}
          {busy && <div className="mt-3" role="status" aria-live="polite">
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600"><span>{stage}</span><span>{progress}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: progress + "%" }} /></div>
          </div>}
          {stage === "Complete" && <p className="mt-2 text-xs font-semibold text-emerald-700">Photo saved successfully.</p>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        </div>
      </div>
    </section>
  );
}

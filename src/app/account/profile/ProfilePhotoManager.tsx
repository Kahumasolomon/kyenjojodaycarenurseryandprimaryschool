"use client";

import { useRef, useState } from "react";
import { cleanupPreviousProfilePhotoAction, saveProfilePhotoAction } from "./actions";
import PhotoCropper from "@/components/shared/PhotoCropper";
import { getProfilePhotoDisplayUrl } from "@/lib/profile-photo-url";

const UPLOAD_TIMEOUT_MS = 150_000;
const MAX_UPLOAD_ATTEMPTS = 3;

type UploadProgress = { loaded: number; total: number; percentage: number };

function uploadProfilePhoto(file: File, signal: AbortSignal, onProgress: (progress: UploadProgress) => void): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", abortRequest);
      callback();
    };
    const abortRequest = () => xhr.abort();

    xhr.open("POST", "/api/profile/photo/upload");
    xhr.responseType = "json";
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", "image/jpeg");
    xhr.upload.onprogress = (event) => {
      const total = event.lengthComputable ? event.total : file.size;
      onProgress({ loaded: event.loaded, total, percentage: total > 0 ? Math.min(100, Math.round((event.loaded / total) * 100)) : 0 });
    };
    xhr.onload = () => {
      const response = xhr.response as { url?: string; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && response?.url) {
        finish(() => resolve({ url: response.url as string }));
      } else {
        finish(() => reject(new Error(response?.error || "Photo upload failed (HTTP " + xhr.status + ").")));
      }
    };
    xhr.onerror = () => finish(() => reject(new Error("Network connection to the school server failed.")));
    xhr.ontimeout = () => finish(() => reject(new Error("The photo upload timed out.")));
    xhr.onabort = () => finish(() => reject(new DOMException("Upload cancelled.", "AbortError")));

    if (signal.aborted) {
      abortRequest();
      return;
    }
    signal.addEventListener("abort", abortRequest, { once: true });
    xhr.send(file);
  });
}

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
  const [transferDiagnostic, setTransferDiagnostic] = useState("");
  const [photoUrl, setPhotoUrl] = useState(currentPhotoUrl);
  const [preparationMs, setPreparationMs] = useState<number | null>(null);
  const [uploadMs, setUploadMs] = useState<number | null>(null);
  const [saveMs, setSaveMs] = useState<number | null>(null);
  const [uploadCompletedAt, setUploadCompletedAt] = useState<string | null>(null);

  function choose(file?: File) {
    if (!file) return;
    setError("");
    setPreparationMs(null);
    setUploadMs(null);
    setSaveMs(null);
    setUploadCompletedAt(null);
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    setPreparedFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setCropFile(file);
  }

  function acceptPrepared(file: File, elapsedMs: number) {
    setPreparedFile(file);
    setPreview(URL.createObjectURL(file));
    setPreparationMs(elapsedMs);
    setStage("Crop complete");
    setCropFile(null);
  }

  async function save() {
    if (!preparedFile || busy) return;
    setBusy(true);
    setProgress(0);
    setStage("Sending photo to the school server");
    setTransferDiagnostic("");
    setError("");

    const uploadStartedAt = performance.now();
    let transferStartedAt: number | null = null;

    try {
      let uploaded: { url: string } | null = null;
      for (let attempt = 1; attempt <= MAX_UPLOAD_ATTEMPTS; attempt++) {
        const controller = new AbortController();
        console.info("[profile-photo-upload] attempt-start", { attempt, fileSize: preparedFile.size, fileType: preparedFile.type });
        try {
          uploaded = await uploadProfilePhoto(preparedFile, controller.signal, (event) => {
            if (transferStartedAt === null) transferStartedAt = performance.now();
            setStage(event.loaded > 0 ? "Uploading photo to the school server" : "Connecting to the school server");
            setTransferDiagnostic(event.loaded.toLocaleString() + " of " + event.total.toLocaleString() + " bytes transferred");
            setProgress(event.percentage);
            console.info("[profile-photo-upload] progress", { attempt, loaded: event.loaded, total: event.total, percentage: event.percentage });
          });
          console.info("[profile-photo-upload] transfer-complete", { attempt, elapsedMs: Math.round(performance.now() - uploadStartedAt), fileSize: preparedFile.size });
          break;
        } catch (attemptError) {
          const message = attemptError instanceof Error ? attemptError.message : "Photo transfer failed.";
          const retryable = (attemptError instanceof Error && attemptError.name === "AbortError")
            || /network|fetch|connection|timed? ?out|timeout|socket|temporar|\b(429|500|502|503|504)\b/i.test(message);
          console.error("[profile-photo-upload] attempt-failed", { attempt, errorName: attemptError instanceof Error ? attemptError.name : "UnknownError", message, elapsedMs: Math.round(performance.now() - uploadStartedAt) });
          if (attempt < MAX_UPLOAD_ATTEMPTS && retryable) {
            setProgress(0);
            setTransferDiagnostic("");
            setStage("Connection interrupted. Retrying photo upload (attempt " + (attempt + 1) + " of " + MAX_UPLOAD_ATTEMPTS + ")…");
            await new Promise((resolve) => window.setTimeout(resolve, 1200));
            continue;
          }
          if (retryable) throw new Error("The connection to the school server was interrupted. The upload was tried three times. Please try again. Your current profile photo has not changed.");
          throw attemptError;
        }
      }

      if (!uploaded?.url) throw new Error("The photo could not be transferred. Your current profile photo has not changed.");
      const uploadFinishedAt = performance.now();
      setUploadMs(uploadFinishedAt - (transferStartedAt ?? uploadStartedAt));
      setUploadCompletedAt(new Date().toLocaleTimeString());
      setStage("Saving photo");
      const saveStartedAt = performance.now();
      const result = await saveProfilePhotoAction(uploaded.url);
      setSaveMs(performance.now() - saveStartedAt);
      if (!result.success) throw new Error(result.error || "Photo could not be saved.");

      setPhotoUrl(uploaded.url);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      setPreparedFile(null);
      setStage("Complete");
      setProgress(100);
      if (result.cleanupUrl) {
        void cleanupPreviousProfilePhotoAction(result.cleanupUrl).catch((cleanupError) => {
          console.error("Previous profile photo cleanup request failed", cleanupError);
        });
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Photo could not be saved.";
      setError(message || "Photo could not be saved. Your current photo has been kept.");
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

  const shownPhoto = preview || getProfilePhotoDisplayUrl(photoUrl);
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("");
  const seconds = (ms: number) => (ms / 1000).toFixed(1) + "s";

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
          {stage === "Crop complete" && preparedFile && !busy && <p role="status" aria-live="polite" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">Cropped photo loaded successfully from temporary browser memory in {preparationMs === null ? "a moment" : seconds(preparationMs)}. It is ready to upload. Your current profile photo will remain unchanged until the new one is saved.</p>}
          {stage === "Saving photo" && uploadMs !== null && <p role="status" aria-live="polite" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">Upload complete in {seconds(uploadMs)} at {uploadCompletedAt}. Saving your new profile photo…</p>}
          {busy && <div className="mt-3" role="status" aria-live="polite">
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600"><span>{stage}</span><span>{progress}%</span></div>
            {transferDiagnostic && <p className="mb-1 text-xs text-slate-500">{transferDiagnostic}</p>}
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: progress + "%" }} /></div>
          </div>}
          {stage === "Complete" && <div className="mt-2 text-xs font-semibold text-emerald-700">
            <p>Photo saved successfully.</p>
            <p className="mt-1 font-normal text-slate-500">Crop {preparationMs === null ? "—" : seconds(preparationMs)} · Upload {uploadMs === null ? "—" : seconds(uploadMs)} · Save {saveMs === null ? "—" : seconds(saveMs)}</p>
            {uploadCompletedAt && <p className="mt-1 font-normal text-slate-500">Upload completed at {uploadCompletedAt}.</p>}
          </div>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        </div>
      </div>
    </section>
  );
}

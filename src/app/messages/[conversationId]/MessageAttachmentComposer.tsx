"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPT = ".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif,audio/*";

export default function MessageAttachmentComposer({ conversationId, replyToId, compact = false, hasText = false }: { conversationId: string; replyToId?: string | null; compact?: boolean; hasText?: boolean }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<BlobPart[]>([]);
  const cancelRecording = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewUrl = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voiceDraft, setVoiceDraft] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [voiceDraftVisible, setVoiceDraftVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const retry = () => {
      if (voiceDraft && !busy) void sendFile(voiceDraft, "voice");
    };
    window.addEventListener("voice-message-retry", retry);
    return () => window.removeEventListener("voice-message-retry", retry);
  }, [voiceDraft, busy]);


  useEffect(() => () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((track) => track.stop());
    if (timer.current) clearInterval(timer.current);
    if (stopTimer.current) clearTimeout(stopTimer.current);
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function clearVoiceDraft() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = null;
    setVoicePreviewUrl(null);
    setVoiceDraftVisible(false);
    setVoiceDraft(null);
  }

  async function prepareMessageImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 2 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot compress the image.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let result: Blob | null = null;
    for (const quality of [0.84, 0.74, 0.64, 0.54, 0.44]) {
      result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
      if (result && result.size <= 2 * 1024 * 1024) break;
    }
    if (!result || result.size > 2 * 1024 * 1024) throw new Error("This photo could not be compressed below 2 MB. Try a smaller image.");
    const baseName = file.name.replace(/\.[^.]+$/, "") || "message-photo";
    return new File([result], baseName + ".webp", { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

async function sendFile(file: File, kind: "file" | "voice", originalName?: string): Promise<boolean> {
    if (file.size > MAX_FILE_BYTES) {
      const message = "Voice messages and attachments must be 20 MB or smaller.";
      if (kind === "voice") {
        setVoiceDraftVisible(false);
        window.dispatchEvent(new CustomEvent("voice-message-upload-state", { detail: { status: "failed", error: message, previewUrl: voicePreviewUrl } }));
      } else setError(message);
      return false;
    }
    setBusy(true);
    setError(null);
    if (kind === "voice") {
      setVoiceDraftVisible(false);
      window.dispatchEvent(new CustomEvent("voice-message-upload-state", { detail: { status: "sending", progress: 0 } }));
    }
    try {
      const safeFileName = file.name.replace(/[\/\\]/g, "_");
      await upload(
        "messages/" + conversationId + "/" + Date.now() + "-" + safeFileName,
        file,
        {
          access: "private",
          handleUploadUrl: "/api/messages/attachments/upload",
          onUploadProgress: (progressEvent) => {
            if (kind === "voice") {
              window.dispatchEvent(new CustomEvent("voice-message-upload-state", {
                detail: { status: "sending", progress: Math.round(progressEvent.percentage) },
              }));
            }
          },
          clientPayload: JSON.stringify({
            conversationId,
            replyToId: replyToId || null,
            learnerId: String(fileInput.current?.form ? new FormData(fileInput.current.form).get("learnerId") || "" : "") || null,
            kind,
            originalName: originalName || file.name,
          }),
        },
      );
      if (kind === "voice") {
        window.dispatchEvent(new CustomEvent("voice-message-upload-state", { detail: { status: "sent" } }));
        clearVoiceDraft();
      }
      router.refresh();
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const friendlyError = /content type mismatch|contentType.*not allowed/i.test(message)
        ? "This browser's recording format was not accepted. The audio format has been retained for retry."
        : /file storage is not configured/i.test(message)
          ? "Voice-message storage is not connected for this preview. Your recording is retained."
          : message || "The voice message could not be sent. Your recording is retained.";
      if (kind === "voice") {
        window.dispatchEvent(new CustomEvent("voice-message-upload-state", { detail: { status: "failed", error: friendlyError, previewUrl: voicePreviewUrl } }));
      } else setError(friendlyError);
      return false;
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
      if (cameraInput.current) cameraInput.current.value = "";
    }
  }

  async function startRecording() {
    setError(null);
    clearVoiceDraft();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported by this browser. Try a recent version of Chrome, Edge or Safari.");
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const activeRecorder = new MediaRecorder(media, mimeType ? { mimeType } : undefined);
      recorder.current = activeRecorder;
      chunks.current = [];
      cancelRecording.current = false;
      activeRecorder.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      activeRecorder.onstop = () => {
        const cancelled = cancelRecording.current;
        const recordedType = activeRecorder.mimeType || "audio/webm";
        // Some browsers label an audio-only WebM recording as video/webm.
        // The stream was created with audio tracks only, so classify it as audio/webm.
        const type = recordedType.toLowerCase().startsWith("video/webm") ? "audio/webm" : recordedType;
        media.getTracks().forEach((track) => track.stop());
        stream.current = null;
        recorder.current = null;
        setRecording(false);
        if (timer.current) clearInterval(timer.current);
        if (stopTimer.current) clearTimeout(stopTimer.current);
        timer.current = null;
        stopTimer.current = null;
        if (!cancelled && chunks.current.length) {
          const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
          const voiceFile = new File(chunks.current, "voice-note-" + Date.now() + "." + extension, { type });
          const url = URL.createObjectURL(voiceFile);
          previewUrl.current = url;
          setVoiceDraft(voiceFile);
          setVoicePreviewUrl(url);
          setVoiceDraftVisible(true);
          // Keep the recording as a draft so the sender can listen before choosing to send.
        }
        chunks.current = [];
      };
      activeRecorder.start(500);
      setSeconds(0);
      setRecording(true);
      timer.current = setInterval(() => setSeconds((value) => value + 1), 1000);
      stopTimer.current = setTimeout(() => {
        if (activeRecorder.state === "recording") activeRecorder.stop();
      }, 180000);
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
      setError("Microphone permission was not granted. Allow microphone access in your browser settings and try again.");
    }
  }

  function stopRecording() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  function cancelVoiceNote() {
    cancelRecording.current = true;
    if (recorder.current?.state === "recording") recorder.current.stop();
    else {
      stream.current?.getTracks().forEach((track) => track.stop());
      setRecording(false);
    }
  }

  return (
    <div className={compact ? "min-w-0" : "mb-2"}>
      <div className={compact ? "flex min-w-0 items-center gap-1" : "flex min-w-0 items-center gap-2"}>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          disabled={busy || recording || voiceDraftVisible}
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
              const prepared = file.type.startsWith("image/") ? await prepareMessageImage(file) : file;
              void sendFile(prepared, "file", file.name);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "The photo could not be prepared.");
            }
          }}
          className="sr-only"
          id={"message-file-" + conversationId}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={busy || recording || voiceDraftVisible}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void sendFile(file, "file");
          }}
          className="sr-only"
          id={"message-camera-" + conversationId}
        />
        {!recording && !voiceDraftVisible && (
          <button type="button" onClick={() => cameraInput.current?.click()} disabled={busy} aria-label="Take a photo" title="Take a photo" className={`flex ${compact ? "h-9 w-9" : "h-10 w-10"} shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-[#1E40AF] disabled:opacity-40`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>
          </button>
        )}
        {!recording && !voiceDraftVisible && (hasText ? (
          <button type="submit" form="composer" aria-label="Send message" title="Send message" disabled={busy} className={`flex ${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white shadow-sm transition hover:bg-[#1E3A8A] disabled:opacity-50`}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
          </button>
        ) : (
          <button type="button" onClick={() => void startRecording()} disabled={busy} aria-label="Record voice message" title="Record voice message" className={`flex ${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white shadow-sm hover:bg-[#1E3A8A] disabled:opacity-50`}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg>
          </button>
        ))}
        {!recording && !voiceDraftVisible && (
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} aria-label="Attach a document or file" title="Attach a document or file" className={`flex ${compact ? "h-9 w-9" : "h-10 w-10"} shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-[#1E40AF] disabled:opacity-40`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.4 11.1-8.9 8.9a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>
          </button>
        )}
        {recording ? (
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-3 py-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white">
              <span className="absolute inset-0 animate-ping rounded-full bg-blue-400/30" />
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg>
            </span>
            <span className="min-w-0 flex-1" role="status">
              <span className="block text-xs font-bold text-[#1E3A8A]">Recording audio</span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-slate-600">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} · Up to 3 minutes</span>
            </span>
            <button type="button" onClick={stopRecording} className="min-h-10 rounded-full bg-[#1E40AF] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1E3A8A]">Stop</button>
            <button type="button" onClick={cancelVoiceNote} aria-label="Cancel recording" title="Cancel recording" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-lg text-slate-600 hover:bg-slate-100">×</button>
          </div>
        ) : voiceDraftVisible && voiceDraft && voicePreviewUrl ? (
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#1E40AF]" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg>
            </span>
            <audio controls src={voicePreviewUrl} className="h-9 min-w-0 flex-1" />
            <button type="button" disabled={busy} onClick={() => void sendFile(voiceDraft, "voice")} aria-label={error ? "Retry sending voice note" : "Send voice note"} title={error ? "Retry sending" : "Send voice note"} className="flex min-h-9 shrink-0 items-center justify-center rounded-full bg-[#1E40AF] px-3 text-[11px] font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
              {error ? "Retry" : "Send"}
            </button>
            <button type="button" disabled={busy} onClick={clearVoiceDraft} aria-label="Discard voice note" title="Discard voice note" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-lg text-slate-600 disabled:opacity-50">×</button>
          </div>
        ) : null}
      </div>
      {busy && <div className="mt-2" role="status" aria-live="polite"><div className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600"><span>Uploading attachment</span><span>{uploadProgress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1E40AF] transition-all" style={{ width: uploadProgress + "%" }} /></div></div>}
      {!compact && <p className="mt-1 pl-1 text-[10px] text-slate-400">Private attachments · 24-hour availability · 20 MB maximum. Images are cropped and compressed before upload.</p>}
      {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
      {preparedImage && error && <button type="button" disabled={busy} onClick={() => void sendFile(preparedImage, "file")} className="mt-2 min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 disabled:opacity-50">Retry prepared image</button>}
    </div>
  );
}

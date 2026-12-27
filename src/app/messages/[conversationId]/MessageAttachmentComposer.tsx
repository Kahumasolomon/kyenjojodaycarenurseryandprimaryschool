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
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voiceDraft, setVoiceDraft] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    setVoiceDraft(null);
  }

  async function sendFile(file: File, kind: "file" | "voice"): Promise<boolean> {
    if (file.size > MAX_FILE_BYTES) {
      setError("Files must be 20 MB or smaller.");
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      const safeFileName = file.name.replace(/[\/\\]/g, "_");
      await upload(
        "messages/" + conversationId + "/" + Date.now() + "-" + safeFileName,
        file,
        {
          access: "private",
          handleUploadUrl: "/api/messages/attachments/upload",
          clientPayload: JSON.stringify({
            conversationId,
            replyToId: replyToId || null,
            learnerId: String(fileInput.current?.form ? new FormData(fileInput.current.form).get("learnerId") || "" : "") || null,
            kind,
            originalName: file.name,
          }),
        },
      );
      if (kind === "voice") clearVoiceDraft();
      router.refresh();
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        /token|blob|storage/i.test(message)
          ? "File storage is not ready. Please ask the school administrator to connect the private file-storage service."
          : message || "The attachment could not be sent. Please try again.",
      );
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
        const type = activeRecorder.mimeType || "audio/webm";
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
          disabled={busy || recording || Boolean(voiceDraft)}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void sendFile(file, "file");
          }}
          className="sr-only"
          id={"message-file-" + conversationId}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={busy || recording || Boolean(voiceDraft)}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void sendFile(file, "file");
          }}
          className="sr-only"
          id={"message-camera-" + conversationId}
        />
        {!recording && !voiceDraft && (
          <label htmlFor={"message-camera-" + conversationId} title="Take a photo" className={`flex ${compact ? "h-8 w-8 text-base" : "h-10 w-10 text-lg"} shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent shadow-sm hover:bg-slate-100 ${busy ? "pointer-events-none opacity-50" : ""}`}>📷</label>
        )}
        {!recording && !voiceDraft && (hasText ? (
          <button type="submit" form="composer" aria-label="Send message" title="Send message" disabled={busy} className={`flex ${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-lg text-white shadow-sm transition hover:bg-[#1E3A8A] disabled:opacity-50`}>➤</button>
        ) : (
          <button type="button" onClick={() => void startRecording()} disabled={busy} aria-label="Record voice message" title="Record voice message" className={`flex ${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-base text-white shadow-sm hover:bg-[#1E3A8A] disabled:opacity-50`}>🎙</button>
        ))}
        {!recording && !voiceDraft && (
          <details className="relative shrink-0">
            <summary
              aria-label="Add an attachment"
              title="Add an attachment"
              className={`flex ${compact ? "h-8 w-8 text-lg" : "h-11 w-11 text-xl"} cursor-pointer list-none items-center justify-center rounded-full bg-transparent text-slate-600 shadow-sm hover:bg-slate-100 [&::-webkit-details-marker]:hidden`}
            >
              +
            </summary>
            <div className="absolute bottom-14 left-0 z-30 min-w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <label
                htmlFor={"message-file-" + conversationId}
                className={"flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-xs font-semibold text-slate-700 hover:bg-emerald-50 " + (busy ? "pointer-events-none opacity-50" : "")}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-lg">▤</span>
                <span>Document, photo or file</span>
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void startRecording()}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-xs font-semibold text-slate-700 hover:bg-emerald-50 disabled:opacity-50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-lg">🎙</span>
                <span>Record voice message</span>
              </button>
            </div>
          </details>
        )}
        {recording ? (
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-rose-600" />
            <span className="min-w-0 flex-1 text-xs font-semibold text-rose-700" role="status">
              Recording · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
            <button type="button" onClick={stopRecording} className="min-h-11 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white">Done</button>
            <button type="button" onClick={cancelVoiceNote} className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600">Cancel</button>
          </div>
        ) : voiceDraft && voicePreviewUrl ? (
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <audio controls src={voicePreviewUrl} className="h-9 min-w-0 flex-1" />
            <button type="button" disabled={busy} onClick={() => void sendFile(voiceDraft, "voice")} aria-label="Send voice note" title="Send voice note" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xl text-white hover:bg-emerald-700 disabled:opacity-50">➤</button>
            <button type="button" disabled={busy} onClick={clearVoiceDraft} aria-label="Discard voice note" title="Discard voice note" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-lg text-slate-600 disabled:opacity-50">×</button>
          </div>
        ) : null}
        {busy && <span className="shrink-0 text-xs text-slate-500" role="status">Uploading…</span>}
      </div>
      {!compact && <p className="mt-1 pl-1 text-[10px] text-slate-400">Private attachments · 24-hour availability · 20 MB maximum</p>}
      {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ACCEPT = ".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif,audio/*";

export default function MessageAttachmentComposer({ conversationId, replyToId }: { conversationId: string; replyToId?: string | null }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<BlobPart[]>([]);
  const cancelRecording = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function sendFile(file: File, kind: "file" | "voice") {
    if (file.size > MAX_FILE_BYTES) {
      setError("Files must be 20 MB or smaller.");
      return;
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
            kind,
            originalName: file.name,
          }),
        },
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The attachment could not be sent.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function startRecording() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported by this browser. Try a recent version of Chrome, Edge or Safari.");
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"].find((type) => MediaRecorder.isTypeSupported(type));
      const activeRecorder = new MediaRecorder(media, mimeType ? { mimeType } : undefined);
      recorder.current = activeRecorder;
      chunks.current = [];
      cancelRecording.current = false;
      activeRecorder.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      activeRecorder.onstop = async () => {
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
          await sendFile(voiceFile, "voice");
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
    else stream.current?.getTracks().forEach((track) => track.stop());
  }

  return (
    <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          disabled={busy || recording}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void sendFile(file, "file");
          }}
          className="sr-only"
          id={"message-file-" + conversationId}
        />
        <label
          htmlFor={"message-file-" + conversationId}
          className={"inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 " + (busy || recording ? "pointer-events-none opacity-50" : "")}
        >
          Attach file
        </label>
        {!recording ? (
          <button type="button" disabled={busy} onClick={() => void startRecording()} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">
            Record voice note
          </button>
        ) : (
          <>
            <span className="text-xs font-semibold text-rose-700">
              Recording · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
            <button type="button" onClick={stopRecording} className="min-h-10 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white">
              Stop and send
            </button>
            <button type="button" onClick={cancelVoiceNote} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600">
              Cancel
            </button>
          </>
        )}
        {busy && <span className="text-xs text-slate-500">Uploading…</span>}
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Private files and voice notes are available for 24 hours. Maximum file size: 20 MB. Voice notes stop at 3 minutes.
      </p>
      {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

type UploadState = {
  status: "sending" | "failed" | "sent";
  previewUrl?: string;
  error?: string;
  progress?: number;
};

export default function VoiceUploadBubble() {
  const [upload, setUpload] = useState<UploadState | null>(null);

  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<UploadState & { status: "sending" | "failed" | "sent" }>).detail;
      setUpload(detail);
      if (detail.status === "sent") {
        window.setTimeout(() => setUpload((current) => current?.status === "sent" ? null : current), 1800);
      }
    };
    window.addEventListener("voice-message-upload-state", update);
    return () => window.removeEventListener("voice-message-upload-state", update);
  }, []);

  if (!upload) return null;

  return (
    <div className="flex justify-end" aria-live="polite">
      <div className="max-w-[90%] rounded-[20px] rounded-br-[7px] bg-[#e5edff] px-3.5 py-3 text-slate-800 shadow-[0_2px_5px_rgba(15,23,42,0.07)] sm:max-w-[75%]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#1E40AF]" aria-hidden="true">♫</span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">Voice message</p>
            {upload.status === "sending" && (
              <div className="mt-1 min-w-40">
                <p className="flex items-center gap-2 text-[11px] text-slate-600">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-300 border-t-[#1E40AF]" />
                  {typeof upload.progress === "number" ? `Uploading voice message · ${upload.progress}%` : "Preparing voice message…"}
                </p>
                {typeof upload.progress === "number" && (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-blue-100">
                    <div className="h-full rounded-full bg-[#1E40AF] transition-[width]" style={{ width: `${Math.max(0, Math.min(100, upload.progress))}%` }} />
                  </div>
                )}
              </div>
            )}
            {upload.status === "failed" && <p className="mt-1 text-[11px] text-rose-700">{upload.error || "Not sent. Your recording is kept here; retry when ready."}</p>}
            {upload.status === "sent" && <p className="mt-1 text-[11px] text-slate-600">Sent ✓</p>}
          </div>
        </div>
        {upload.status === "failed" && upload.previewUrl && (
          <audio controls preload="none" src={upload.previewUrl} aria-label="Listen to the unsent voice message" className="mt-2 h-8 w-full max-w-[240px]" />
        )}
        {upload.status === "failed" && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("voice-message-retry"))}
            className="mt-2 min-h-8 rounded-full bg-[#1E40AF] px-3 text-[11px] font-semibold text-white hover:bg-[#1E3A8A]"
          >
            Retry sending
          </button>
        )}
      </div>
    </div>
  );
}

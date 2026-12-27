"use client";

import { useRef, useState } from "react";

function formatTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const seconds = Math.floor(value);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export default function VoiceMessagePlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  async function togglePlayback() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      try {
        await element.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      element.pause();
      setPlaying(false);
    }
  }

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex w-full max-w-[260px] min-w-0 items-center gap-2.5 rounded-2xl border border-blue-100 bg-white/90 px-3 py-2.5 shadow-sm">
      <audio
        className="hidden"
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); }}
      />
      <button
        type="button"
        onClick={() => void togglePlayback()}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E40AF] text-white shadow-sm transition hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
      >
        {playing ? (
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M7 4.8c0-.8.9-1.3 1.6-.9l11 7.1a1.2 1.2 0 0 1 0 2L8.6 20.1c-.7.4-1.6-.1-1.6-.9V4.8Z"/></svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold text-slate-700">Voice message</span>
          <span className="shrink-0 text-[10px] tabular-nums text-slate-500">{formatTime(currentTime)} / {formatTime(duration)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          aria-label="Seek voice message"
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audio.current) audio.current.currentTime = next;
            setCurrentTime(next);
          }}
          className="block h-1.5 w-full cursor-pointer accent-[#1E40AF]"
          style={{ background: `linear-gradient(to right, #1E40AF ${progress}%, #dbeafe ${progress}%)` }}
        />
      </div>
    </div>
  );
}

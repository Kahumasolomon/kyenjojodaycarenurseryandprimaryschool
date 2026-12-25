"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { markNotificationReadAction, openNotificationAction } from "@/app/notifications/actions";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
};

export default function NotificationBellClient({
  unreadCount,
  recent,
}: {
  unreadCount: number;
  recent: NotificationItem[];
}) {
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const seenUnreadIds = useRef<Set<string> | null>(null);
  const [position, setPosition] = useState({ top: 0, left: 12, width: 352 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelTitleRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setMounted(true);
    try {
      setSoundEnabled(window.localStorage.getItem("school-notification-sound") === "on");
    } catch {
      setSoundEnabled(false);
    }
  }, []);

  const playNotificationSound = useCallback(() => {
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(740, context.currentTime);
      oscillator.frequency.setValueAtTime(880, context.currentTime + 0.09);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.24);
      oscillator.onended = () => { void context.close(); };
    } catch {
      // Sound is optional; a blocked or unavailable audio device must not affect notifications.
    }
  }, []);

  const toggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      window.localStorage.setItem("school-notification-sound", next ? "on" : "off");
    } catch {
      // Keep the in-memory setting if storage is unavailable.
    }
    if (next) playNotificationSound();
  }, [soundEnabled, playNotificationSound]);

  useEffect(() => {
    const unreadIds = new Set(recent.filter((item) => !item.isRead).map((item) => item.id));
    if (seenUnreadIds.current === null) {
      seenUnreadIds.current = unreadIds;
      return;
    }
    const hasNewUnread = [...unreadIds].some((id) => !seenUnreadIds.current?.has(id));
    seenUnreadIds.current = unreadIds;
    if (hasNewUnread && soundEnabled && !document.hidden) playNotificationSound();
  }, [recent, unreadCount, soundEnabled, playNotificationSound]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const gutter = 12;
    const width = Math.min(352, window.innerWidth - gutter * 2);
    const left = Math.max(gutter, Math.min(rect.right - width, window.innerWidth - width - gutter));
    const maxPanelHeight = Math.min(520, Math.max(220, window.innerHeight - 24));
    const preferredTop = rect.bottom + 8;
    const top = Math.max(gutter, Math.min(preferredTop, window.innerHeight - maxPanelHeight - gutter));
    setPosition({ top, left, width });
  }, []);

  useEffect(() => {
    if (open && mounted) panelTitleRef.current?.focus();
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePosition]);

  const panel = open && mounted ? createPortal(
    <div
      ref={panelRef}
      id="notifications-panel"
      role="dialog"
      aria-labelledby="notifications-panel-title"
      className="fixed z-[1000] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl"
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: `min(520px, calc(100dvh - ${position.top + 24}px))`,
      }}
      aria-label="Notifications"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
        <div>
          <p ref={panelTitleRef} id="notifications-panel-title" tabIndex={-1} className="text-sm font-bold text-slate-900 outline-none">Notifications</p>
          <p className="text-xs text-slate-500">{unreadCount} unread</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className="min-h-11 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {soundEnabled ? "Sound on" : "Sound off"}
          </button>
          <Link href="/notifications" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500">View all</Link>
        </div>
      </div>
      {recent.length ? (
        <ul className="divide-y divide-slate-100">
          {recent.map((item) => (
            <li key={item.id} className={item.isRead ? "px-4 py-3" : "bg-indigo-50/70 px-4 py-3"}>
              <div className="flex items-start gap-2">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-slate-200" : "bg-indigo-600"}`} />
                <div className="min-w-0 flex-1">
                  {item.link ? (
                    <form action={openNotificationAction} onSubmit={() => setOpen(false)}>
                      <input type="hidden" name="notificationId" value={item.id} />
                      <button type="submit" className="block min-h-11 w-full cursor-pointer rounded-lg py-1 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500">
                        <p className="break-words text-xs font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-1 break-words text-xs text-slate-600">{item.message}</p>
                        <time className="mt-2 block text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
                      </button>
                    </form>
                  ) : (
                    <>
                      <p className="break-words text-xs font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 break-words text-xs text-slate-600">{item.message}</p>
                      <time className="mt-2 block text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
                    </>
                  )}
                  {!item.isRead && (
                    <form action={markNotificationReadAction} className="mt-2" onSubmit={() => setOpen(false)}>
                      <input type="hidden" name="notificationId" value={item.id} />
                      <button className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-slate-500 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">Mark as read</button>
                    </form>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="px-4 py-7 text-center text-sm text-slate-500">You are all caught up.</p>}
    </div>,
    document.body
  ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? "notifications-panel" : undefined}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
      {panel}
    </>
  );
}

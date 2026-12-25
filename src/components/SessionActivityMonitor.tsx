"use client";

import { useEffect } from "react";

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const HEARTBEAT_THROTTLE_MS = 45 * 1000;
const CHANNEL_NAME = "school-session-activity";

export default function SessionActivityMonitor() {
  useEffect(() => {
    let disposed = false;
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;
    let channel: BroadcastChannel | undefined;
    let lastActivityAt = Date.now();
    let lastHeartbeatAt = 0;
    let initialized = false;

    const loginPath = window.location.pathname.startsWith("/admin")
      ? "/admin/login"
      : "/login";

    const expireSession = () => {
      if (disposed) return;
      if (expiryTimer) clearTimeout(expiryTimer);
      void fetch("/api/logout", { method: "POST", credentials: "same-origin", keepalive: true })
        .catch(() => undefined)
        .finally(() => {
          if (!disposed) window.location.assign(loginPath + "?reason=timeout");
        });
    };

    const scheduleExpiry = () => {
      if (expiryTimer) clearTimeout(expiryTimer);
      const remaining = IDLE_LIMIT_MS - (Date.now() - lastActivityAt);
      if (remaining <= 0) {
        expireSession();
        return;
      }
      expiryTimer = setTimeout(scheduleExpiry, remaining);
    };

    const sendHeartbeat = async () => {
      const now = Date.now();
      if (now - lastHeartbeatAt < HEARTBEAT_THROTTLE_MS) return;
      lastHeartbeatAt = now;

      try {
        const response = await fetch("/api/session/activity", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          keepalive: true,
        });
        if (response.status === 401 || response.status === 403) expireSession();
      } catch {
        // Do not log out on a transient network failure. The server-side
        // expiry remains authoritative and will reject requests after 30 minutes.
      }
    };

    const markActivity = () => {
      if (!initialized || disposed) return;
      lastActivityAt = Date.now();
      scheduleExpiry();
      try {
        channel?.postMessage({ type: "activity", at: lastActivityAt });
      } catch {
        // Cross-tab synchronization is an enhancement, not a requirement.
      }
      void sendHeartbeat();
    };

    const handleRemoteActivity = (event: MessageEvent) => {
      if (event.data?.type !== "activity" || typeof event.data.at !== "number") return;
      if (event.data.at > lastActivityAt) {
        lastActivityAt = event.data.at;
        scheduleExpiry();
      }
    };

    const initialize = async () => {
      try {
        const response = await fetch("/api/session/activity", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) {
          expireSession();
          return;
        }
        const data = await response.json();
        if (typeof data.remainingMs !== "number") {
          expireSession();
          return;
        }

        // Use the server's persisted expiry so a reload cannot reset an idle session.
        lastActivityAt = Date.now() - Math.max(0, IDLE_LIMIT_MS - data.remainingMs);
        initialized = true;
        scheduleExpiry();
      } catch {
        // Keep the page usable during a temporary network interruption. Protected
        // server requests still enforce the persisted expiry.
        initialized = true;
        scheduleExpiry();
      }
    };

    try {
      if ("BroadcastChannel" in window) {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.addEventListener("message", handleRemoteActivity);
      }
    } catch {
      channel = undefined;
    }

    const activityEvents: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "touchstart",
      "scroll",
      "wheel",
    ];
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, markActivity, { passive: true })
    );

    void initialize();

    return () => {
      disposed = true;
      if (expiryTimer) clearTimeout(expiryTimer);
      activityEvents.forEach((eventName) =>
        window.removeEventListener(eventName, markActivity)
      );
      channel?.removeEventListener("message", handleRemoteActivity);
      channel?.close();
    };
  }, []);

  return null;
}

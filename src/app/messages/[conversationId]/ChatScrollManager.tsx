"use client";

import { useEffect, useRef } from "react";

export default function ChatScrollManager({ latestMessageId }: { latestMessageId: string }) {
  const wasNearBottom = useRef(true);
  const initialized = useRef(false);

  useEffect(() => {
    const container = document.querySelector<HTMLElement>(".chat-scroll");
    if (!container) return;

    const updatePositionState = () => {
      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      wasNearBottom.current = distanceFromBottom < 140;
    };

    const scrollToMessageHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#message-")) return false;
      const targetId = decodeURIComponent(hash.slice(1));
      const target = document.getElementById(targetId);
      if (!target || !container.contains(target)) return false;
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      container.scrollTop += targetRect.top - containerRect.top - (container.clientHeight - targetRect.height) / 2;
      updatePositionState();
      return true;
    };

    const scheduleHashScroll = (fallbackToBottom = false) => {
      requestAnimationFrame(() => {
        if (!scrollToMessageHash() && fallbackToBottom) {
          container.scrollTop = container.scrollHeight;
          updatePositionState();
        }
      });
    };

    const handleHashChange = () => scheduleHashScroll();
    container.addEventListener("scroll", updatePositionState, { passive: true });
    window.addEventListener("hashchange", handleHashChange);

    if (!initialized.current) {
      initialized.current = true;
      wasNearBottom.current = true;
      scheduleHashScroll(true);
    } else if (window.location.hash.startsWith("#message-")) {
      scheduleHashScroll();
    } else if (wasNearBottom.current) {
      requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
        updatePositionState();
      });
    }

    return () => {
      container.removeEventListener("scroll", updatePositionState);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [latestMessageId]);

  return null;
}

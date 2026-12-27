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

    container.addEventListener("scroll", updatePositionState, { passive: true });

    if (!initialized.current) {
      initialized.current = true;
      wasNearBottom.current = true;
      requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
        updatePositionState();
      });
    } else if (wasNearBottom.current) {
      requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
        updatePositionState();
      });
    }

    return () => container.removeEventListener("scroll", updatePositionState);
  }, [latestMessageId]);

  return null;
}

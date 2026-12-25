"use client";

import { useEffect } from "react";
import { markConversationReadAction } from "../actions";

/** Keep the open conversation's read cursor current while the user is viewing it. */
export default function MarkConversationRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    const markRead = () => {
      if (document.visibilityState === "visible") {
        void markConversationReadAction(conversationId);
      }
    };

    markRead();
    const timer = window.setInterval(markRead, 10000);
    window.addEventListener("focus", markRead);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", markRead);
    };
  }, [conversationId]);

  return null;
}

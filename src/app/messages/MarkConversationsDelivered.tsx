"use client";

import { useEffect } from "react";
import { markConversationDeliveredAction } from "./actions";

/** Record delivery after the signed-in user's inbox has loaded their conversations. */
export default function MarkConversationsDelivered({ conversationIds }: { conversationIds: string[] }) {
  useEffect(() => {
    if (document.visibilityState !== "visible") return;
    void Promise.all(conversationIds.map((id) => markConversationDeliveredAction(id)));
  }, [conversationIds]);

  return null;
}

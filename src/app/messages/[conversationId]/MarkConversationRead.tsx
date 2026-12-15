"use client";
import { useEffect } from "react";
import { markConversationReadAction } from "../actions";

export default function MarkConversationRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    void markConversationReadAction(conversationId);
  }, [conversationId]);
  return null;
}

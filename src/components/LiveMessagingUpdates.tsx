"use client";

import { createRealtimeClient, type MaterializedLiveQuerySubscription, type SealedLiveQuery } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type ActivitySignal = {
  id: string;
  conversationUpdatedAt: Date;
  messageCount: number;
  latestMessageChange: Date | null;
  attachmentCount: number;
  latestAttachmentChange: Date | null;
  reactionCount: number;
  latestReactionChange: Date | null;
  deliveryCount: number;
  latestDeliveryChange: Date | null;
  acknowledgementCount: number;
  latestAcknowledgementChange: Date | null;
  revisionCount: number;
  latestRevisionChange: Date | null;
  moderationCount: number;
  latestModerationChange: Date | null;
  visibilityCount: number;
  latestVisibilityChange: Date | null;
  latestMembershipChange: Date | null;
  latestAdminRestrictionChange: Date | null;
  ownMembershipState: unknown;
};

type Props = {
  conversationId?: string;
  intervalMs?: number;
};

export default function LiveMessagingUpdates({ conversationId, intervalMs = 5000 }: Props) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let disposed = false;
    let client: ReturnType<typeof createRealtimeClient> | null = null;
    let subscription: MaterializedLiveQuerySubscription<ActivitySignal> | null = null;
    let stopAutoRenew: (() => void) | null = null;
    let retryTimer: number | undefined;
    let refreshTimer: number | undefined;
    let initialRowsReceived = false;

    const endpoint = conversationId
      ? `/api/messages/realtime?conversationId=${encodeURIComponent(conversationId)}`
      : "/api/messages/realtime";

    const refreshSoon = () => {
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!disposed) router.refresh();
      }, 120);
    };

    const fetchSealedQuery = async () => {
      const response = aw...[truncated]
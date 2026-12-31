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
      const response = await fetch(endpoint, { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error(`Realtime setup failed (${response.status})`);
      return (await response.json()) as SealedLiveQuery<ActivitySignal>;
    };

    const clearConnection = () => {
      stopAutoRenew?.();
      stopAutoRenew = null;
      subscription?.unsubscribe();
      subscription = null;
      client?.close();
      client = null;
    };

    const scheduleRetry = () => {
      setConnected(false);
      if (disposed || retryTimer !== undefined) return;
      retryTimer = window.setTimeout(() => {
        retryTimer = undefined;
        clearConnection();
        void connect();
      }, 3000);
    };

    const connect = async () => {
      setConnected(false);
      try {
        const sealedQuery = await fetchSealedQuery();
        if (disposed) return;
        const url = process.env.NEXT_PUBLIC_NEON_REALTIME_URL;
        if (!url) throw new Error("Realtime URL is not configured");
        client = createRealtimeClient({ url });
        const liveSubscription = client.subscribe(sealedQuery, { sealer: { seal: fetchSealedQuery } });
        subscription = liveSubscription;
        stopAutoRenew = liveSubscription.autoRenew();
        subscription.onStateChange((state) => {
          if (disposed) return;
          setConnected(state.status === "live");
          if (state.status === "error") scheduleRetry();
        });
        subscription.onUpdate((update) => {
          if (disposed) return;
          if (update.type === "changes") {
            refreshSoon();
          } else if (initialRowsReceived) {
            refreshSoon();
          } else {
            initialRowsReceived = true;
          }
        });

      } catch {
        scheduleRetry();
      }
    };

    void connect();

    return () => {
      disposed = true;
      setConnected(false);
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      clearConnection();
    };
  }, [conversationId, router]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = connected ? undefined : window.setInterval(refresh, intervalMs);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [connected, intervalMs, router]);

  return null;
}

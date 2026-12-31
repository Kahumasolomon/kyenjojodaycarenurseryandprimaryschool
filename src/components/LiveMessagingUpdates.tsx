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
  intervalMs?: numbe
import { createRealtime, rawSql } from "@neon/realtime/server";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { canAccessConversation } from "@/lib/conversations";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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

const activityColumns = `
  c."updatedAt" AS "conversationUpdatedAt",
  (SELECT COUNT(*)::int FROM "ConversationMessage" m
    WHERE m."conversationId" = c."id") AS "messageCount",
  (SELECT MAX(COALESCE(m."deletedAt", m."editedAt", m."createdAt"))
    FROM "ConversationMessage" m WHERE m."conversationId" = c."id") AS "latestMessageChange",
  (SELECT COUNT(*)::int FROM "ConversationAttachment" a
    JOIN "ConversationMessage" m ON m."id" = a."messageId"
    WHERE m."conversationId" = c."id") AS "attachmentCount",
  (SELECT MAX(COALESCE(a."deletedAt", a."createdAt"))
    FROM "ConversationAttachment" a
    JOIN "ConversationMessage" m ON m."id" = a."messageId"
    WHERE m."conversationId" = c."id") AS "latestAttachmentChange",
  (SELECT COUNT(*)::int FROM "ConversationMessageReaction" r
    JOIN "ConversationMessage" m ON m."id" = r."messageId"
    WHERE m."conversationId" = c."id") AS "reactionCount",
  (SELECT MAX(r."createdAt") FROM "ConversationMessageReaction" r
    JOIN "ConversationM...[truncated]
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
    JOIN "ConversationMessage" m ON m."id" = r."messageId"
    WHERE m."conversationId" = c."id") AS "latestReactionChange",
  (SELECT COUNT(*)::int FROM "ConversationMessageDelivery" d
    JOIN "ConversationMessage" m ON m."id" = d."messageId"
    WHERE m."conversationId" = c."id") AS "deliveryCount",
  (SELECT MAX(COALESCE(d."readAt", d."deliveredAt", d."createdAt"))
    FROM "ConversationMessageDelivery" d
    JOIN "ConversationMessage" m ON m."id" = d."messageId"
    WHERE m."conversationId" = c."id") AS "latestDeliveryChange",
  (SELECT COUNT(*)::int FROM "AnnouncementAcknowledgement" a
    JOIN "ConversationMessage" m ON m."id" = a."messageId"
    WHERE m."conversationId" = c."id") AS "acknowledgementCount",
  (SELECT MAX(a."acknowledgedAt") FROM "AnnouncementAcknowledgement" a
    JOIN "ConversationMessage" m ON m."id" = a."messageId"
    WHERE m."conversationId" = c."id") AS "latestAcknowledgementChange",
  (SELECT COUNT(*)::int FROM "AnnouncementRevision" r
    JOIN "ConversationMessage" m ON m."id" = r."messageId"
    WHERE m."conversationId" = c."id") AS "revisionCount",
  (SELECT MAX(r."createdAt") FROM "AnnouncementRevision" r
    JOIN "ConversationMessage" m ON m."id" = r."messageId"
    WHERE m."conversationId" = c."id") AS "latestRevisionChange",
  (SELECT COUNT(*)::int FROM "ConversationModerationEvent" e
    WHERE e."conversationId" = c."id") AS "moderationCount",
  (SELECT MAX(e."createdAt") FROM "ConversationModerationEvent" e
    WHERE e."conversationId" = c."id") AS "latestModerationChange",
  (SELECT COUNT(*)::int FROM "ConversationMessageVisibility" v
    JOIN "ConversationMessage" m ON m."id" = v."messageId"
    WHERE m."conversationId" = c."id") AS "visibilityCount",
  (SELECT MAX(v."createdAt") FROM "ConversationMessageVisibility" v
    JOIN "ConversationMessage" m ON m."id" = v."messageId"
    WHERE m."conversationId" = c."id") AS "latestVisibilityChange",
  (SELECT MAX(GREATEST(
      COALESCE(cm."lastReadAt", cm."joinedAt"),
      COALESCE(cm."postingRestrictedUntil", cm."joinedAt"),
      COALESCE(cm."clearedAt", cm."joinedAt"),
      COALESCE(cm."hiddenAt", cm."joinedAt")
    ))
    FROM "ConversationMember" cm WHERE cm."conversationId" = c."id") AS "latestMembershipChange",
  (SELECT MAX(a."createdAt") FROM "AuditLog" a
    WHERE a."action" IN ('ADMIN_MESSAGING_RESTRICTED', 'ADMIN_MESSAGING_RESTRICTION_LIFTED')
      AND a."details" LIKE '%' || $2 || '%') AS "latestAdminRestrictionChange",
  (SELECT json_build_array(
      cm."lastReadAt", cm."isMuted", cm."isPinned", cm."archivedAt",
      cm."postingRestrictedUntil", cm."postingRestrictionReason",
      cm."postingRestrictedById", cm."clearedAt", cm."hiddenAt"
    )
    FROM "ConversationMember" cm
    WHERE cm."conversationId" = c."id" AND cm."userId" = $2) AS "ownMembershipState"
`;

function getRealtime() {
  const secret = process.env.NEON_REALTIME_SECRET;
  if (!secret) throw new Error("Realtime is not configured");
  return createRealtime({ secret, db: "neondb" });
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversationId = new URL(request.url).searchParams.get("conversationId");
  const realtime = getRealtime();

  if (conversationId) {
    if (!(await canAccessConversation(user.id, conversationId))) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const query = rawSql<ActivitySignal>(
      `SELECT c."id" AS "id", ${activityColumns}
       FROM "Conversation" c
       WHERE c."id" = $1
         AND EXISTS (
           SELECT 1 FROM "ConversationMember" own
           WHERE own."conversationId" = c."id"
             AND own."userId" = $2
             AND own."hiddenAt" IS NULL
         )`,
      [conversationId, user.id]
    );

    return NextResponse.json(await realtime.seal({ query }), {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  }

  const query = rawSql<ActivitySignal>(
    `SELECT cm."id" AS "id", ${activityColumns}
     FROM "ConversationMember" cm
     JOIN "Conversation" c ON c."id" = cm."conversationId"
     WHERE cm."userId" = $1 AND cm."hiddenAt" IS NULL`,
    [user.id, user.id]
  );

  return NextResponse.json(await realtime.seal({ query }), {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

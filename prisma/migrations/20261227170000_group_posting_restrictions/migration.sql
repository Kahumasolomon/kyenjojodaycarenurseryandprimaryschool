ALTER TABLE "ConversationMember"
ADD COLUMN "postingRestrictedUntil" TIMESTAMP(3),
ADD COLUMN "postingRestrictionReason" TEXT,
ADD COLUMN "postingRestrictedById" TEXT;

ALTER TABLE "ConversationMember"
ADD CONSTRAINT "ConversationMember_postingRestrictedById_fkey"
FOREIGN KEY ("postingRestrictedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ConversationMember_postingRestrictedUntil_idx"
ON "ConversationMember"("postingRestrictedUntil");

CREATE TABLE "ConversationModerationEvent" (
  "id" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "durationMinutes" INTEGER,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConversationModerationEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ConversationModerationEvent_conversationId_createdAt_idx"
ON "ConversationModerationEvent"("conversationId", "createdAt");
CREATE INDEX "ConversationModerationEvent_targetId_createdAt_idx"
ON "ConversationModerationEvent"("targetId", "createdAt");
CREATE INDEX "ConversationModerationEvent_actorId_createdAt_idx"
ON "ConversationModerationEvent"("actorId", "createdAt");

ALTER TABLE "ConversationModerationEvent"
ADD CONSTRAINT "ConversationModerationEvent_conversationId_fkey"
FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationModerationEvent"
ADD CONSTRAINT "ConversationModerationEvent_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConversationModerationEvent"
ADD CONSTRAINT "ConversationModerationEvent_targetId_fkey"
FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

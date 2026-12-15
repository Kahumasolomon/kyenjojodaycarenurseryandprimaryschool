CREATE TYPE "ConversationType" AS ENUM ('DIRECT', 'GROUP', 'ANNOUNCEMENT');

CREATE TABLE "Conversation" (
  "id" TEXT NOT NULL,
  "type" "ConversationType" NOT NULL,
  "title" TEXT,
  "directKey" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ConversationMember" (
  "id" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastReadAt" TIMESTAMP(3),
  "isMuted" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "ConversationMember_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ConversationMessage" (
  "id" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "editedAt" TIMESTAMP(3),
  CONSTRAINT "ConversationMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Conversation_directKey_key" ON "Conversation"("directKey");
CREATE INDEX "Conversation_type_updatedAt_idx" ON "Conversation"("type", "updatedAt");
CREATE INDEX "Conversation_createdById_idx" ON "Conversation"("createdById");
CREATE UNIQUE INDEX "ConversationMember_conversationId_userId_key" ON "ConversationMember"("conversationId", "userId");
CREATE INDEX "ConversationMember_userId_joinedAt_idx" ON "ConversationMember"("userId", "joinedAt");
CREATE INDEX "ConversationMessage_conversationId_createdAt_idx" ON "ConversationMessage"("conversationId", "createdAt");
CREATE INDEX "ConversationMessage_senderId_createdAt_idx" ON "ConversationMessage"("senderId", "createdAt");

ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationMessage" ADD CONSTRAINT "ConversationMessage_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationMessage" ADD CONSTRAINT "ConversationMessage_senderId_fkey"
  FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Bring legacy one-to-one messages into the shared inbox without losing history.
-- Mark migrated conversations as read so historical messages do not appear as new alerts.
WITH legacy_pairs AS (
  SELECT
    LEAST("senderId", "receiverId") AS user_a,
    GREATEST("senderId", "receiverId") AS user_b,
    MIN("createdAt") AS first_message_at,
    MAX("createdAt") AS last_message_at
  FROM "Message"
  GROUP BY LEAST("senderId", "receiverId"), GREATEST("senderId", "receiverId")
)
INSERT INTO "Conversation" ("id", "type", "title", "directKey", "createdById", "createdAt", "updatedAt")
SELECT
  'legacy-conversation-' || md5(user_a || ':' || user_b),
  'DIRECT'::"ConversationType",
  NULL,
  user_a || ':' || user_b,
  user_a,
  first_message_at,
  last_message_at
FROM legacy_pairs
ON CONFLICT ("directKey") DO NOTHING;

WITH legacy_pairs AS (
  SELECT
    LEAST("senderId", "receiverId") AS user_a,
    GREATEST("senderId", "receiverId") AS user_b
  FROM "Message"
  GROUP BY LEAST("senderId", "receiverId"), GREATEST("senderId", "receiverId")
),
participants AS (
  SELECT user_a AS user_id, user_a || ':' || user_b AS direct_key FROM legacy_pairs
  UNION
  SELECT user_b AS user_id, user_a || ':' || user_b AS direct_key FROM legacy_pairs
)
INSERT INTO "ConversationMember" ("id", "conversationId", "userId", "joinedAt", "lastReadAt", "isMuted")
SELECT
  'legacy-member-' || md5(c.id || ':' || p.user_id),
  c.id,
  p.user_id,
  c."createdAt",
  c."updatedAt",
  false
FROM participants p
JOIN "Conversation" c ON c."directKey" = p.direct_key
ON CONFLICT ("conversationId", "userId") DO NOTHING;

INSERT INTO "ConversationMessage" ("id", "conversationId", "senderId", "content", "createdAt", "editedAt")
SELECT
  'legacy-message-' || m.id,
  c.id,
  m."senderId",
  m.content,
  m."createdAt",
  NULL
FROM "Message" m
JOIN "Conversation" c
  ON c."directKey" = LEAST(m."senderId", m."receiverId") || ':' || GREATEST(m."senderId", m."receiverId")
ON CONFLICT ("id") DO NOTHING;

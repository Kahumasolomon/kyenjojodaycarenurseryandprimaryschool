ALTER TABLE "ConversationMember"
  ADD COLUMN "clearedAt" TIMESTAMP(3),
  ADD COLUMN "hiddenAt" TIMESTAMP(3);

CREATE TABLE "ConversationMessageVisibility" (
  "id" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConversationMessageVisibility_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ConversationMessageVisibility_messageId_userId_key"
  ON "ConversationMessageVisibility"("messageId", "userId");
CREATE INDEX "ConversationMessageVisibility_userId_createdAt_idx"
  ON "ConversationMessageVisibility"("userId", "createdAt");

ALTER TABLE "ConversationMessageVisibility"
  ADD CONSTRAINT "ConversationMessageVisibility_messageId_fkey"
  FOREIGN KEY ("messageId") REFERENCES "ConversationMessage"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationMessageVisibility"
  ADD CONSTRAINT "ConversationMessageVisibility_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

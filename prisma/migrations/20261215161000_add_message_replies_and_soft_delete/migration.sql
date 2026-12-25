ALTER TABLE "ConversationMessage"
  ADD COLUMN "deletedAt" TIMESTAMP(3),
  ADD COLUMN "replyToId" TEXT;

ALTER TABLE "ConversationMessage"
  ADD CONSTRAINT "ConversationMessage_replyToId_fkey"
  FOREIGN KEY ("replyToId") REFERENCES "ConversationMessage"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ConversationMessage_replyToId_idx"
  ON "ConversationMessage"("replyToId");

ALTER TABLE "ConversationMessage"
ADD COLUMN "learnerId" TEXT;

CREATE INDEX "ConversationMessage_learnerId_createdAt_idx"
ON "ConversationMessage"("learnerId", "createdAt");

ALTER TABLE "ConversationMessage"
ADD CONSTRAINT "ConversationMessage_learnerId_fkey"
FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

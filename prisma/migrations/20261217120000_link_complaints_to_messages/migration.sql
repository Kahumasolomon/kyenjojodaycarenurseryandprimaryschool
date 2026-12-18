ALTER TABLE "Complaint"
  ADD COLUMN "recipientId" TEXT,
  ADD COLUMN "conversationId" TEXT;

CREATE INDEX "Complaint_recipientId_idx" ON "Complaint"("recipientId");
CREATE INDEX "Complaint_conversationId_idx" ON "Complaint"("conversationId");

ALTER TABLE "Complaint"
  ADD CONSTRAINT "Complaint_recipientId_fkey"
  FOREIGN KEY ("recipientId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Complaint"
  ADD CONSTRAINT "Complaint_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AnnouncementAcknowledgement" (
  "id" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "acknowledgedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnnouncementAcknowledgement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AnnouncementAcknowledgement_messageId_userId_key"
ON "AnnouncementAcknowledgement"("messageId","userId");
CREATE INDEX "AnnouncementAcknowledgement_messageId_acknowledgedAt_idx"
ON "AnnouncementAcknowledgement"("messageId","acknowledgedAt");
ALTER TABLE "AnnouncementAcknowledgement"
ADD CONSTRAINT "AnnouncementAcknowledgement_messageId_fkey"
FOREIGN KEY ("messageId") REFERENCES "ConversationMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AnnouncementAcknowledgement"
ADD CONSTRAINT "AnnouncementAcknowledgement_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

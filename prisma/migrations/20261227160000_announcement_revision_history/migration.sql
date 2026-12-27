CREATE TABLE "AnnouncementRevision" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "previousTitle" TEXT NOT NULL,
    "previousContent" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnnouncementRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AnnouncementRevision_messageId_createdAt_idx"
ON "AnnouncementRevision"("messageId", "createdAt");
CREATE INDEX "AnnouncementRevision_editorId_createdAt_idx"
ON "AnnouncementRevision"("editorId", "createdAt");

ALTER TABLE "AnnouncementRevision"
ADD CONSTRAINT "AnnouncementRevision_messageId_fkey"
FOREIGN KEY ("messageId") REFERENCES "ConversationMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AnnouncementRevision"
ADD CONSTRAINT "AnnouncementRevision_editorId_fkey"
FOREIGN KEY ("editorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

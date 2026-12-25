CREATE TABLE "ConversationAttachment" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "blobPathname" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConversationAttachment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ConversationAttachment_blobPathname_key" ON "ConversationAttachment"("blobPathname");
CREATE INDEX "ConversationAttachment_expiresAt_deletedAt_idx" ON "ConversationAttachment"("expiresAt", "deletedAt");
CREATE INDEX "ConversationAttachment_messageId_idx" ON "ConversationAttachment"("messageId");
CREATE INDEX "ConversationAttachment_senderId_createdAt_idx" ON "ConversationAttachment"("senderId", "createdAt");

ALTER TABLE "ConversationAttachment" ADD CONSTRAINT "ConversationAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "ConversationMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationAttachment" ADD CONSTRAINT "ConversationAttachment_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

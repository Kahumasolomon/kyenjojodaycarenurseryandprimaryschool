CREATE TABLE "ConversationMessageDelivery" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConversationMessageDelivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ConversationMessageDelivery_messageId_recipientId_key"
ON "ConversationMessageDelivery"("messageId", "recipientId");

CREATE INDEX "ConversationMessageDelivery_recipientId_deliveredAt_readAt_idx"
ON "ConversationMessageDelivery"("recipientId", "deliveredAt", "readAt");

ALTER TABLE "ConversationMessageDelivery"
ADD CONSTRAINT "ConversationMessageDelivery_messageId_fkey"
FOREIGN KEY ("messageId") REFERENCES "ConversationMessage"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ConversationMessageDelivery"
ADD CONSTRAINT "ConversationMessageDelivery_recipientId_fkey"
FOREIGN KEY ("recipientId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

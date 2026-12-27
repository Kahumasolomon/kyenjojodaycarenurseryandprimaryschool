ALTER TABLE "Conversation" ADD COLUMN "systemGroupKey" TEXT;
CREATE UNIQUE INDEX "Conversation_systemGroupKey_key" ON "Conversation"("systemGroupKey");

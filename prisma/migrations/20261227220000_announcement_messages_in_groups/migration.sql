ALTER TABLE "ConversationMessage"
ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'MESSAGE',
ADD COLUMN "announcementTitle" TEXT,
ADD COLUMN "requiresAcknowledgement" BOOLEAN NOT NULL DEFAULT false;

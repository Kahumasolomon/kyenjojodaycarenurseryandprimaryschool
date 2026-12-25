-- Track the most recent real user activity for server-enforced idle expiry.
-- Existing sessions receive a fresh 30-minute window when this migration is applied.
ALTER TABLE "Session"
ADD COLUMN "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Track the most recent real user activity for server-enforced idle expiry.
-- Preserve expired sessions; valid existing sessions receive a fresh 30-minute window.
ALTER TABLE "Session"
ADD COLUMN "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Session"
SET "expiresAt" = CURRENT_TIMESTAMP + INTERVAL '30 minutes'
WHERE "expiresAt" > CURRENT_TIMESTAMP;

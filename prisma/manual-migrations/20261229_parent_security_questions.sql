-- Applied to the Neon production branch on 2026-12-29.
-- Additive nullable fields: existing parent accounts remain valid and can set up
-- their recovery questions from Profile Settings after signing in.
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "securityQuestionOne" TEXT,
  ADD COLUMN IF NOT EXISTS "securityAnswerOneHash" TEXT,
  ADD COLUMN IF NOT EXISTS "securityQuestionTwo" TEXT,
  ADD COLUMN IF NOT EXISTS "securityAnswerTwoHash" TEXT;

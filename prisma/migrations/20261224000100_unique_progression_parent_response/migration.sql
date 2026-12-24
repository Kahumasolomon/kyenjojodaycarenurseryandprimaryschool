-- Ensure each linked parent account can respond only once to a progression case.
CREATE UNIQUE INDEX "LearnerProgressionParentResponse_progressionId_userId_key"
ON "LearnerProgressionParentResponse" ("progressionId", "userId");
CREATE TABLE "LearnerProgression" (
  "id" TEXT NOT NULL,
  "learnerId" TEXT NOT NULL,
  "sourceAcademicYearId" TEXT NOT NULL,
  "targetAcademicYearId" TEXT NOT NULL,
  "sourceClassLevel" TEXT NOT NULL,
  "sourceStream" TEXT,
  "proposedClassLevel" TEXT NOT NULL,
  "proposedStream" TEXT,
  "recommendationType" TEXT NOT NULL,
  "recommendationReason" TEXT NOT NULL,
  "recommendedByTeacherId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  "parentResponseDeadline" TIMESTAMP(3),
  "finalDecision" TEXT,
  "finalClassLevel" TEXT,
  "finalStream" TEXT,
  "approvedByUserId" TEXT,
  "approvedAt" TIMESTAMP(3),
  "approvalReason" TEXT,
  "overrideReason" TEXT,
  "conversationId" TEXT,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LearnerProgression_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LearnerProgressionParentResponse" (
  "id" TEXT NOT NULL,
  "progressionId" TEXT NOT NULL,
  "guardianId" TEXT,
  "userId" TEXT,
  "response" TEXT NOT NULL,
  "message" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LearnerProgressionParentResponse_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "LearnerProgressionEvent" (
  "id" TEXT NOT NULL,
  "progressionId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "eventType" TEXT NOT NULL,
  "fromStatus" TEXT,
  "toStatus" TEXT,
  "reason" TEXT,
  "metadata" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LearnerProgressionEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnerProgression_learnerId_targetAcademicYearId_key" ON "LearnerProgression"("learnerId", "targetAcademicYearId");
CREATE INDEX "LearnerProgression_status_targetAcademicYearId_idx" ON "LearnerProgression"("status", "targetAcademicYearId");
CREATE INDEX "LearnerProgression_recommendedByTeacherId_status_idx" ON "LearnerProgression"("recommendedByTeacherId", "status");
CREATE INDEX "LearnerProgressionParentResponse_progressionId_createdAt_idx" ON "LearnerProgressionParentResponse"("progressionId", "createdAt");
CREATE INDEX "LearnerProgressionEvent_progressionId_createdAt_idx" ON "LearnerProgressionEvent"("progressionId", "createdAt");
CREATE INDEX "LearnerProgressionEvent_actorUserId_createdAt_idx" ON "LearnerProgressionEvent"("actorUserId", "createdAt");
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_sourceAcademicYearId_fkey" FOREIGN KEY ("sourceAcademicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_targetAcademicYearId_fkey" FOREIGN KEY ("targetAcademicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_recommendedByTeacherId_fkey" FOREIGN KEY ("recommendedByTeacherId") REFERENCES "TeacherProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProgression" ADD CONSTRAINT "LearnerProgression_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionParentResponse" ADD CONSTRAINT "LearnerProgressionParentResponse_progressionId_fkey" FOREIGN KEY ("progressionId") REFERENCES "LearnerProgression"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionParentResponse" ADD CONSTRAINT "LearnerProgressionParentResponse_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "GuardianProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionParentResponse" ADD CONSTRAINT "LearnerProgressionParentResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionEvent" ADD CONSTRAINT "LearnerProgressionEvent_progressionId_fkey" FOREIGN KEY ("progressionId") REFERENCES "LearnerProgression"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionEvent" ADD CONSTRAINT "LearnerProgressionEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
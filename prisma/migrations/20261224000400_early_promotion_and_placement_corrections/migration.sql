-- Record explicit approvals for early promotions and placement corrections.
ALTER TABLE "LearnerProgression"
  ADD COLUMN "earlyPromotion" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "earlyPromotionReason" TEXT;

CREATE TABLE "LearnerProgressionApproval" (
  "id" TEXT NOT NULL,
  "progressionId" TEXT NOT NULL,
  "approverUserId" TEXT NOT NULL,
  "approvalRole" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LearnerProgressionApproval_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnerProgressionApproval_progressionId_approvalRole_key"
  ON "LearnerProgressionApproval"("progressionId", "approvalRole");
CREATE INDEX "LearnerProgressionApproval_approverUserId_approvedAt_idx"
  ON "LearnerProgressionApproval"("approverUserId", "approvedAt");
ALTER TABLE "LearnerProgressionApproval"
  ADD CONSTRAINT "LearnerProgressionApproval_progressionId_fkey"
  FOREIGN KEY ("progressionId") REFERENCES "LearnerProgression"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearnerProgressionApproval"
  ADD CONSTRAINT "LearnerProgressionApproval_approverUserId_fkey"
  FOREIGN KEY ("approverUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "LearnerPlacementCorrection" (
  "id" TEXT NOT NULL,
  "learnerId" TEXT NOT NULL,
  "academicYearId" TEXT NOT NULL,
  "sourceClassLevel" TEXT NOT NULL,
  "sourceStream" TEXT,
  "correctedClassLevel" TEXT NOT NULL,
  "correctedStream" TEXT,
  "reason" TEXT NOT NULL,
  "requestedByTeacherId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "approvedAt" TIMESTAMP(3),
  CONSTRAINT "LearnerPlacementCorrection_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LearnerPlacementCorrection_learnerId_createdAt_idx"
  ON "LearnerPlacementCorrection"("learnerId", "createdAt");
CREATE INDEX "LearnerPlacementCorrection_status_academicYearId_idx"
  ON "LearnerPlacementCorrection"("status", "academicYearId");
ALTER TABLE "LearnerPlacementCorrection"
  ADD CONSTRAINT "LearnerPlacementCorrection_learnerId_fkey"
  FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerPlacementCorrection"
  ADD CONSTRAINT "LearnerPlacementCorrection_academicYearId_fkey"
  FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LearnerPlacementCorrection"
  ADD CONSTRAINT "LearnerPlacementCorrection_requestedByTeacherId_fkey"
  FOREIGN KEY ("requestedByTeacherId") REFERENCES "TeacherProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "LearnerPlacementCorrectionApproval" (
  "id" TEXT NOT NULL,
  "correctionId" TEXT NOT NULL,
  "approverUserId" TEXT NOT NULL,
  "approvalRole" TEXT NOT NULL,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LearnerPlacementCorrectionApproval_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnerPlacementCorrectionApproval_correctionId_approvalRole_key"
  ON "LearnerPlacementCorrectionApproval"("correctionId", "approvalRole");
CREATE INDEX "LearnerPlacementCorrectionApproval_approverUserId_approvedAt_idx"
  ON "LearnerPlacementCorrectionApproval"("approverUserId", "approvedAt");
ALTER TABLE "LearnerPlacementCorrectionApproval"
  ADD CONSTRAINT "LearnerPlacementCorrectionApproval_correctionId_fkey"
  FOREIGN KEY ("correctionId") REFERENCES "LearnerPlacementCorrection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearnerPlacementCorrectionApproval"
  ADD CONSTRAINT "LearnerPlacementCorrectionApproval_approverUserId_fkey"
  FOREIGN KEY ("approverUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

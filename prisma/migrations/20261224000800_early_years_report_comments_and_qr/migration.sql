CREATE TABLE "ReportCardRecord" (
  "id" TEXT NOT NULL,
  "learnerId" TEXT NOT NULL,
  "academicTermId" TEXT NOT NULL,
  "classLevel" TEXT NOT NULL,
  "stream" TEXT,
  "classTeacherComment" TEXT,
  "headTeacherComment" TEXT,
  "verificationToken" TEXT,
  "verificationStatus" TEXT NOT NULL DEFAULT 'DRAFT',
  "issuedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "issuedByUserId" TEXT,
  "updatedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReportCardRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReportCardRecord_verificationToken_key"
  ON "ReportCardRecord"("verificationToken");
CREATE UNIQUE INDEX "ReportCardRecord_learnerId_academicTermId_key"
  ON "ReportCardRecord"("learnerId", "academicTermId");
CREATE INDEX "ReportCardRecord_academicTermId_verificationStatus_idx"
  ON "ReportCardRecord"("academicTermId", "verificationStatus");

ALTER TABLE "ReportCardRecord"
  ADD CONSTRAINT "ReportCardRecord_learnerId_fkey"
  FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReportCardRecord"
  ADD CONSTRAINT "ReportCardRecord_academicTermId_fkey"
  FOREIGN KEY ("academicTermId") REFERENCES "AcademicTerm"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

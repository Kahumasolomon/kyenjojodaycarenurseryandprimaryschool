-- Preserve the academic year and term in which each learner was admitted.
ALTER TABLE "LearnerProfile"
  ADD COLUMN "admissionAcademicYearId" TEXT,
  ADD COLUMN "admissionTermId" TEXT;

ALTER TABLE "LearnerProfile"
  ADD CONSTRAINT "LearnerProfile_admissionAcademicYearId_fkey"
  FOREIGN KEY ("admissionAcademicYearId") REFERENCES "AcademicYear"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearnerProfile"
  ADD CONSTRAINT "LearnerProfile_admissionTermId_fkey"
  FOREIGN KEY ("admissionTermId") REFERENCES "AcademicTerm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "LearnerProfile_admissionAcademicYearId_idx" ON "LearnerProfile"("admissionAcademicYearId");
CREATE INDEX "LearnerProfile_admissionTermId_idx" ON "LearnerProfile"("admissionTermId");

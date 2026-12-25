-- Scope newly created exams to a class and subject while retaining legacy exams.
ALTER TABLE "Exam"
  ADD COLUMN "classLevel" TEXT,
  ADD COLUMN "subjectId" TEXT,
  ADD COLUMN "stream" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Exam"
  ADD CONSTRAINT "Exam_subjectId_fkey"
  FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Exam_classLevel_subjectId_term_year_idx"
  ON "Exam"("classLevel", "subjectId", "term", "year");

-- Existing marks remain approved; newly submitted marks will explicitly be PENDING.
ALTER TABLE "Mark"
  ADD COLUMN "approvalStatus" TEXT NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedByUserId" TEXT,
  ADD COLUMN "reviewNote" TEXT;

CREATE INDEX "Mark_approvalStatus_idx" ON "Mark"("approvalStatus");

CREATE TABLE "MarkChangeRequest" (
  "id" TEXT NOT NULL,
  "markId" TEXT NOT NULL,
  "proposedScore" INTEGER NOT NULL,
  "requestedByTeacherId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedByUserId" TEXT,
  "reviewNote" TEXT,
  CONSTRAINT "MarkChangeRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MarkChangeRequest_markId_fkey"
    FOREIGN KEY ("markId") REFERENCES "Mark"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MarkChangeRequest_requestedByTeacherId_fkey"
    FOREIGN KEY ("requestedByTeacherId") REFERENCES "TeacherProfile"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "MarkChangeRequest_status_requestedAt_idx"
  ON "MarkChangeRequest"("status", "requestedAt");
CREATE INDEX "MarkChangeRequest_markId_idx"
  ON "MarkChangeRequest"("markId");
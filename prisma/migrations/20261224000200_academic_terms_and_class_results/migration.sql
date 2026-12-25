-- Shared academic terms and class-level end-of-term result submissions.
CREATE TYPE "AcademicTermStatus" AS ENUM ('UPCOMING', 'ACTIVE', 'COMPLETED');

CREATE TABLE "AcademicTerm" (
  "id" TEXT NOT NULL,
  "academicYearId" TEXT NOT NULL,
  "termNumber" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "status" "AcademicTermStatus" NOT NULL DEFAULT 'UPCOMING',
  "completedAt" TIMESTAMP(3),
  "completedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademicTerm_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AcademicTerm_termNumber_check" CHECK ("termNumber" BETWEEN 1 AND 3)
);

CREATE TABLE "ClassTermResultSubmission" (
  "id" TEXT NOT NULL,
  "academicTermId" TEXT NOT NULL,
  "classLevel" TEXT NOT NULL,
  "stream" TEXT NOT NULL DEFAULT '',
  "submittedByTeacherId" TEXT NOT NULL,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClassTermResultSubmission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademicTerm_academicYearId_termNumber_key" ON "AcademicTerm"("academicYearId", "termNumber");
CREATE INDEX "AcademicTerm_academicYearId_status_idx" ON "AcademicTerm"("academicYearId", "status");
CREATE UNIQUE INDEX "AcademicTerm_one_active_per_year_key" ON "AcademicTerm"("academicYearId") WHERE "status" = 'ACTIVE';
CREATE UNIQUE INDEX "ClassTermResultSubmission_academicTermId_classLevel_stream_key" ON "ClassTermResultSubmission"("academicTermId", "classLevel", "stream");
CREATE INDEX "ClassTermResultSubmission_submittedByTeacherId_submittedAt_idx" ON "ClassTermResultSubmission"("submittedByTeacherId", "submittedAt");

ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_completedByUserId_fkey" FOREIGN KEY ("completedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClassTermResultSubmission" ADD CONSTRAINT "ClassTermResultSubmission_academicTermId_fkey" FOREIGN KEY ("academicTermId") REFERENCES "AcademicTerm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClassTermResultSubmission" ADD CONSTRAINT "ClassTermResultSubmission_submittedByTeacherId_fkey" FOREIGN KEY ("submittedByTeacherId") REFERENCES "TeacherProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill all existing academic years with exactly three term records.
INSERT INTO "AcademicTerm" ("id", "academicYearId", "termNumber", "name", "status", "createdAt", "updatedAt")
SELECT 'term_' || y."id" || '_' || n, y."id", n, 'Term ' || n, 'UPCOMING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "AcademicYear" y CROSS JOIN generate_series(1, 3) AS n;

ALTER TABLE "Exam" ADD COLUMN "academicTermId" TEXT;
CREATE INDEX "Exam_academicTermId_idx" ON "Exam"("academicTermId");
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_academicTermId_fkey" FOREIGN KEY ("academicTermId") REFERENCES "AcademicTerm"("id") ON DELETE SET NULL ON UPDATE CASCADE;
UPDATE "Exam" e SET "academicTermId" = t."id"
FROM "AcademicYear" y
JOIN "AcademicTerm" t ON t."academicYearId" = y."id"
WHERE y."name" = e."year"::TEXT AND t."name" = e."term";


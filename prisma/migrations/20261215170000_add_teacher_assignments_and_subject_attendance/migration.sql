-- Add teacher responsibility assignments and subject-based attendance.
-- These four tables were absent from the read-only production schema inventory.

CREATE TABLE "ClassTeacherAssignment" (
  "id" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "classLevel" TEXT NOT NULL,
  "stream" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClassTeacherAssignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TeacherSubjectAssignment" (
  "id" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "classLevel" TEXT NOT NULL,
  "stream" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeacherSubjectAssignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SubjectAttendanceSession" (
  "id" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "classLevel" TEXT NOT NULL,
  "stream" TEXT NOT NULL DEFAULT '',
  "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SubjectAttendanceSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SubjectAttendance" (
  "id" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "learnerId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SubjectAttendance_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClassTeacherAssignment_teacherId_key"
  ON "ClassTeacherAssignment"("teacherId");
CREATE UNIQUE INDEX "ClassTeacherAssignment_classLevel_key"
  ON "ClassTeacherAssignment"("classLevel");

CREATE UNIQUE INDEX "TeacherSubjectAssignment_teacherId_subjectId_classLevel_stream_key"
  ON "TeacherSubjectAssignment"("teacherId", "subjectId", "classLevel", "stream");
CREATE INDEX "TeacherSubjectAssignment_classLevel_subjectId_idx"
  ON "TeacherSubjectAssignment"("classLevel", "subjectId");

CREATE UNIQUE INDEX "SubjectAttendanceSession_subjectId_classLevel_stream_date_key"
  ON "SubjectAttendanceSession"("subjectId", "classLevel", "stream", "date");
CREATE INDEX "SubjectAttendanceSession_teacherId_date_idx"
  ON "SubjectAttendanceSession"("teacherId", "date");
CREATE INDEX "SubjectAttendanceSession_classLevel_subjectId_date_idx"
  ON "SubjectAttendanceSession"("classLevel", "subjectId", "date");

CREATE UNIQUE INDEX "SubjectAttendance_sessionId_learnerId_key"
  ON "SubjectAttendance"("sessionId", "learnerId");
CREATE INDEX "SubjectAttendance_learnerId_markedAt_idx"
  ON "SubjectAttendance"("learnerId", "markedAt");

ALTER TABLE "ClassTeacherAssignment"
  ADD CONSTRAINT "ClassTeacherAssignment_teacherId_fkey"
  FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TeacherSubjectAssignment"
  ADD CONSTRAINT "TeacherSubjectAssignment_teacherId_fkey"
  FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeacherSubjectAssignment"
  ADD CONSTRAINT "TeacherSubjectAssignment_subjectId_fkey"
  FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SubjectAttendanceSession"
  ADD CONSTRAINT "SubjectAttendanceSession_teacherId_fkey"
  FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SubjectAttendanceSession"
  ADD CONSTRAINT "SubjectAttendanceSession_subjectId_fkey"
  FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SubjectAttendance"
  ADD CONSTRAINT "SubjectAttendance_sessionId_fkey"
  FOREIGN KEY ("sessionId") REFERENCES "SubjectAttendanceSession"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SubjectAttendance"
  ADD CONSTRAINT "SubjectAttendance_learnerId_fkey"
  FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

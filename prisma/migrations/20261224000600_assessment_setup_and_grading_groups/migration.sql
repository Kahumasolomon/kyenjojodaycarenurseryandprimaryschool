-- Separate grading bands by school class group and prevent duplicate class assessments.
ALTER TABLE "GradingScale"
  ADD COLUMN "classGroup" TEXT NOT NULL DEFAULT 'EARLY_YEARS';

CREATE INDEX "GradingScale_classGroup_maxScore_idx"
  ON "GradingScale"("classGroup", "maxScore");

CREATE UNIQUE INDEX "Exam_name_academicTermId_classLevel_subjectId_stream_key"
  ON "Exam"("name", "academicTermId", "classLevel", "subjectId", "stream");

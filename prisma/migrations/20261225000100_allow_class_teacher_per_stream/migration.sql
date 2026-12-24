-- A class may contain several streams, each with its own class teacher.
-- Keep teacherId unique so one teacher has one class-teacher responsibility.
DROP INDEX IF EXISTS "ClassTeacherAssignment_classLevel_key";
UPDATE "ClassTeacherAssignment" SET "stream" = '' WHERE "stream" IS NULL;
ALTER TABLE "ClassTeacherAssignment" ALTER COLUMN "stream" SET DEFAULT '';
ALTER TABLE "ClassTeacherAssignment" ALTER COLUMN "stream" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "ClassTeacherAssignment_classLevel_stream_key"
  ON "ClassTeacherAssignment" ("classLevel", "stream");

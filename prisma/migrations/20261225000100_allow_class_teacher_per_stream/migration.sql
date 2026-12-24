-- A class may contain several streams, each with its own class teacher.
-- Keep teacherId unique so one teacher has one class-teacher responsibility.
DROP INDEX IF EXISTS "ClassTeacherAssignment_classLevel_key";
CREATE INDEX IF NOT EXISTS "ClassTeacherAssignment_classLevel_stream_idx"
  ON "ClassTeacherAssignment" ("classLevel", "stream");

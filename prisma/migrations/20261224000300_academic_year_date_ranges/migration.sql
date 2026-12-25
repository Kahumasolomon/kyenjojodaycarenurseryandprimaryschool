-- Add explicit school-selected date ranges to academic years.
ALTER TABLE "AcademicYear"
  ADD COLUMN "startDate" TIMESTAMP(3),
  ADD COLUMN "endDate" TIMESTAMP(3);

ALTER TABLE "AcademicYear"
  ADD CONSTRAINT "AcademicYear_date_range_check"
  CHECK ("startDate" IS NULL OR "endDate" IS NULL OR "startDate" <= "endDate");

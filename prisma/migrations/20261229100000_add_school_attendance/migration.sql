CREATE TABLE "SchoolAttendance" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'GATE',
    "learnerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SchoolAttendance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SchoolAttendance_learnerId_date_key" ON "SchoolAttendance"("learnerId", "date");
CREATE INDEX "SchoolAttendance_date_idx" ON "SchoolAttendance"("date");
CREATE INDEX "SchoolAttendance_status_date_idx" ON "SchoolAttendance"("status", "date");
ALTER TABLE "SchoolAttendance" ADD CONSTRAINT "SchoolAttendance_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "LearnerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "SchoolAttendance" ("id", "date", "status", "source", "learnerId", "createdAt", "updatedAt")
SELECT md5(random()::text || clock_timestamp()::text || a."id"), a."date", a."status", 'LEGACY_CLASS_REGISTER', a."learnerId", NOW(), NOW()
FROM "Attendance" a
WHERE a."date" < date_trunc('day', NOW() AT TIME ZONE 'Africa/Kampala')
ON CONFLICT ("learnerId", "date") DO NOTHING;

INSERT INTO "SchoolAttendance" ("id", "date", "status", "source", "learnerId", "createdAt", "updatedAt")
SELECT md5(random()::text || clock_timestamp()::text || g."learnerId" || date_trunc('day', g."timestamp" AT TIME ZONE 'Africa/Kampala')::text),
       date_trunc('day', g."timestamp" AT TIME ZONE 'Africa/Kampala'),
       'PRESENT', 'GATE', g."learnerId", NOW(), NOW()
FROM "GateLog" g
WHERE g."type" = 'ARRIVAL'
  AND (g."timestamp" AT TIME ZONE 'Africa/Kampala')::time >= TIME '06:00'
  AND (g."timestamp" AT TIME ZONE 'Africa/Kampala')::time <= TIME '20:00'
GROUP BY g."learnerId", date_trunc('day', g."timestamp" AT TIME ZONE 'Africa/Kampala')
ON CONFLICT ("learnerId", "date")
DO UPDATE SET "status" = 'PRESENT', "source" = 'GATE', "updatedAt" = NOW();

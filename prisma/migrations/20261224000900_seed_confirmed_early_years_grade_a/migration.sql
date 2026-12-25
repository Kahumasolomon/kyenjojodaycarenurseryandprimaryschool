INSERT INTO "GradingScale" ("id", "classGroup", "minScore", "maxScore", "grade", "comment", "createdAt")
SELECT 'seed-early-years-grade-a-95-100', 'EARLY_YEARS', 95, 100, 'A', NULL, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1
  FROM "GradingScale"
  WHERE "classGroup" = 'EARLY_YEARS'
    AND "grade" = 'A'
    AND "minScore" = 95
    AND "maxScore" = 100
);

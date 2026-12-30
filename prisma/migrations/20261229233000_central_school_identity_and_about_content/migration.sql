-- Replace the obsolete seeded public identity without changing learner, parent or staff records.
UPDATE "SchoolSetting"
SET "value" = 'Kyenjojo Daycare Nursery and Primary School'
WHERE "key" = 'school_name'
  AND lower(trim("value")) = lower('Lords Care Junior School');

UPDATE "SchoolSetting"
SET "value" = 'Education is an Investment'
WHERE "key" = 'motto'
  AND lower(trim("value")) = lower('We Trust God For Success');

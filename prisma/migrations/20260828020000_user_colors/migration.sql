CREATE TYPE "UserColor" AS ENUM ('CORAL', 'GOLD', 'LEAF', 'MINT', 'SKY', 'LAVENDER', 'PINK', 'PEACH');

ALTER TABLE "User"
  ADD COLUMN "profileColor" "UserColor" NOT NULL DEFAULT 'CORAL';

WITH ranked_readers AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (ORDER BY "createdAt", "username", "id") AS position
  FROM "User"
  WHERE "role" = 'READER'
)
UPDATE "User" AS target
SET "profileColor" = CASE ((ranked.position - 1) % 8)
  WHEN 0 THEN 'CORAL'::"UserColor"
  WHEN 1 THEN 'GOLD'::"UserColor"
  WHEN 2 THEN 'LEAF'::"UserColor"
  WHEN 3 THEN 'MINT'::"UserColor"
  WHEN 4 THEN 'SKY'::"UserColor"
  WHEN 5 THEN 'LAVENDER'::"UserColor"
  WHEN 6 THEN 'PINK'::"UserColor"
  ELSE 'PEACH'::"UserColor"
END
FROM ranked_readers AS ranked
WHERE target."id" = ranked."id";

ALTER TABLE "StoryRevision" ADD COLUMN "promptProviderUserId" UUID;

UPDATE "StoryRevision" AS revision
SET "promptProviderUserId" = "User"."id"
FROM "User"
WHERE "User"."role" = 'READER'
  AND revision."promptProviderName" IS NOT NULL
  AND (
    LOWER(revision."promptProviderName") = LOWER("User"."name")
    OR LOWER(revision."promptProviderName") = LOWER("User"."username")
  );

CREATE INDEX "StoryRevision_promptProviderUserId_idx" ON "StoryRevision"("promptProviderUserId");

ALTER TABLE "StoryRevision"
ADD CONSTRAINT "StoryRevision_promptProviderUserId_fkey"
FOREIGN KEY ("promptProviderUserId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

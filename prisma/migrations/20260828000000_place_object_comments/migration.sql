CREATE TYPE "StoryPromptType" AS ENUM ('LEGACY_WORDS_EMOTION', 'PLACE_OBJECT_EMOTION');

ALTER TABLE "StoryRevision"
  ADD COLUMN "promptType" "StoryPromptType" NOT NULL DEFAULT 'LEGACY_WORDS_EMOTION',
  ADD COLUMN "place" VARCHAR(120),
  ADD COLUMN "objectWord" VARCHAR(80),
  ALTER COLUMN "word1" DROP NOT NULL,
  ALTER COLUMN "word2" DROP NOT NULL;

ALTER TABLE "StoryRevision"
  ADD CONSTRAINT "StoryRevision_prompt_shape_check" CHECK (
    (
      "promptType" = 'LEGACY_WORDS_EMOTION'
      AND "word1" IS NOT NULL
      AND "word2" IS NOT NULL
      AND "place" IS NULL
      AND "objectWord" IS NULL
    )
    OR
    (
      "promptType" = 'PLACE_OBJECT_EMOTION'
      AND "word1" IS NULL
      AND "word2" IS NULL
      AND "place" IS NOT NULL
      AND "objectWord" IS NOT NULL
    )
  );

CREATE INDEX "StoryRevision_place_idx" ON "StoryRevision"("place");
CREATE INDEX "StoryRevision_objectWord_idx" ON "StoryRevision"("objectWord");

CREATE TABLE "StoryComment" (
  "id" UUID NOT NULL,
  "storyId" UUID NOT NULL,
  "storyRevisionId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StoryComment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StoryComment_content_check" CHECK (char_length(btrim("content")) BETWEEN 30 AND 3000)
);

CREATE UNIQUE INDEX "StoryComment_storyId_userId_key" ON "StoryComment"("storyId", "userId");
CREATE INDEX "StoryComment_storyId_createdAt_idx" ON "StoryComment"("storyId", "createdAt");
CREATE INDEX "StoryComment_storyRevisionId_idx" ON "StoryComment"("storyRevisionId");
CREATE INDEX "StoryComment_userId_createdAt_idx" ON "StoryComment"("userId", "createdAt");

ALTER TABLE "StoryComment"
  ADD CONSTRAINT "StoryComment_storyId_fkey"
  FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StoryComment"
  ADD CONSTRAINT "StoryComment_storyRevisionId_fkey"
  FOREIGN KEY ("storyRevisionId") REFERENCES "StoryRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StoryComment"
  ADD CONSTRAINT "StoryComment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

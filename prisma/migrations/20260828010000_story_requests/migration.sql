CREATE TYPE "StoryRequestStatus" AS ENUM ('PENDING', 'FULFILLED', 'DECLINED');

CREATE TABLE "StoryRequest" (
  "id" UUID NOT NULL,
  "requesterId" UUID NOT NULL,
  "place" VARCHAR(120) NOT NULL,
  "objectWord" VARCHAR(80) NOT NULL,
  "emotionWord" VARCHAR(80) NOT NULL,
  "status" "StoryRequestStatus" NOT NULL DEFAULT 'PENDING',
  "storyId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "resolvedAt" TIMESTAMP(3),
  CONSTRAINT "StoryRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StoryRequest_resolution_check" CHECK (
    ("status" = 'PENDING' AND "storyId" IS NULL AND "resolvedAt" IS NULL)
    OR ("status" = 'FULFILLED' AND "storyId" IS NOT NULL AND "resolvedAt" IS NOT NULL)
    OR ("status" = 'DECLINED' AND "storyId" IS NULL AND "resolvedAt" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "StoryRequest_storyId_key" ON "StoryRequest"("storyId");
CREATE INDEX "StoryRequest_status_createdAt_idx" ON "StoryRequest"("status", "createdAt");
CREATE INDEX "StoryRequest_requesterId_createdAt_idx" ON "StoryRequest"("requesterId", "createdAt");

ALTER TABLE "StoryRequest"
  ADD CONSTRAINT "StoryRequest_requesterId_fkey"
  FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StoryRequest"
  ADD CONSTRAINT "StoryRequest_storyId_fkey"
  FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

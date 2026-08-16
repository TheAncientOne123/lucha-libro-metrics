CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'READER');
CREATE TYPE "StoryStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "StorySource" AS ENUM ('FRIENDS', 'WEBSITE', 'COMPETITION', 'RANDOM_GENERATOR', 'OTHER');

CREATE SEQUENCE "story_code_seq" START 1;

CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "username" VARCHAR(32) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'READER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deactivatedAt" TIMESTAMP(3),
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "userId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LoginThrottle" (
    "id" UUID NOT NULL,
    "keyHash" CHAR(64) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "blockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LoginThrottle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Story" (
    "id" UUID NOT NULL,
    "storyCode" VARCHAR(20) NOT NULL,
    "status" "StoryStatus" NOT NULL DEFAULT 'DRAFT',
    "currentRevisionId" UUID,
    "createdById" UUID NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Story_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StoryRevision" (
    "id" UUID NOT NULL,
    "storyId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "content" TEXT NOT NULL,
    "word1" VARCHAR(80) NOT NULL,
    "word2" VARCHAR(80) NOT NULL,
    "emotionWord" VARCHAR(80) NOT NULL,
    "writingTimeSeconds" INTEGER,
    "source" "StorySource",
    "promptProviderName" VARCHAR(120),
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StoryRevision_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StoryRevision_version_check" CHECK ("version" > 0),
    CONSTRAINT "StoryRevision_writing_time_check" CHECK ("writingTimeSeconds" IS NULL OR "writingTimeSeconds" BETWEEN 0 AND 300)
);

CREATE TABLE "StoryFeedback" (
    "id" UUID NOT NULL,
    "storyId" UUID NOT NULL,
    "storyRevisionId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "overallRating" INTEGER NOT NULL,
    "clarityRating" INTEGER NOT NULL,
    "interestRating" INTEGER NOT NULL,
    "wordIntegrationRating" INTEGER NOT NULL,
    "emotionClarityRating" INTEGER NOT NULL,
    "likedMost" TEXT,
    "improvementSuggestion" TEXT,
    "additionalFeedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StoryFeedback_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StoryFeedback_ratings_check" CHECK (
      "overallRating" BETWEEN 1 AND 5 AND
      "clarityRating" BETWEEN 1 AND 5 AND
      "interestRating" BETWEEN 1 AND 5 AND
      "wordIntegrationRating" BETWEEN 1 AND 5 AND
      "emotionClarityRating" BETWEEN 1 AND 5
    )
);

CREATE TABLE "Reaction" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "label" VARCHAR(40) NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Reaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FeedbackReaction" (
    "feedbackId" UUID NOT NULL,
    "reactionId" UUID NOT NULL,
    "otherText" VARCHAR(200),
    CONSTRAINT "FeedbackReaction_pkey" PRIMARY KEY ("feedbackId", "reactionId")
);

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "LoginThrottle_keyHash_key" ON "LoginThrottle"("keyHash");
CREATE INDEX "LoginThrottle_blockedUntil_idx" ON "LoginThrottle"("blockedUntil");
CREATE UNIQUE INDEX "Story_storyCode_key" ON "Story"("storyCode");
CREATE UNIQUE INDEX "Story_currentRevisionId_key" ON "Story"("currentRevisionId");
CREATE INDEX "Story_status_publishedAt_idx" ON "Story"("status", "publishedAt");
CREATE INDEX "Story_createdById_idx" ON "Story"("createdById");
CREATE INDEX "StoryRevision_storyId_createdAt_idx" ON "StoryRevision"("storyId", "createdAt");
CREATE INDEX "StoryRevision_emotionWord_idx" ON "StoryRevision"("emotionWord");
CREATE INDEX "StoryRevision_word1_idx" ON "StoryRevision"("word1");
CREATE INDEX "StoryRevision_word2_idx" ON "StoryRevision"("word2");
CREATE UNIQUE INDEX "StoryRevision_storyId_version_key" ON "StoryRevision"("storyId", "version");
CREATE INDEX "StoryFeedback_storyRevisionId_idx" ON "StoryFeedback"("storyRevisionId");
CREATE INDEX "StoryFeedback_userId_createdAt_idx" ON "StoryFeedback"("userId", "createdAt");
CREATE INDEX "StoryFeedback_storyId_createdAt_idx" ON "StoryFeedback"("storyId", "createdAt");
CREATE UNIQUE INDEX "StoryFeedback_storyId_userId_key" ON "StoryFeedback"("storyId", "userId");
CREATE UNIQUE INDEX "Reaction_code_key" ON "Reaction"("code");
CREATE INDEX "Reaction_isActive_displayOrder_idx" ON "Reaction"("isActive", "displayOrder");
CREATE INDEX "FeedbackReaction_reactionId_idx" ON "FeedbackReaction"("reactionId");

ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Story" ADD CONSTRAINT "Story_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Story" ADD CONSTRAINT "Story_currentRevisionId_fkey" FOREIGN KEY ("currentRevisionId") REFERENCES "StoryRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StoryRevision" ADD CONSTRAINT "StoryRevision_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoryRevision" ADD CONSTRAINT "StoryRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StoryFeedback" ADD CONSTRAINT "StoryFeedback_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StoryFeedback" ADD CONSTRAINT "StoryFeedback_storyRevisionId_fkey" FOREIGN KEY ("storyRevisionId") REFERENCES "StoryRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StoryFeedback" ADD CONSTRAINT "StoryFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FeedbackReaction" ADD CONSTRAINT "FeedbackReaction_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "StoryFeedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FeedbackReaction" ADD CONSTRAINT "FeedbackReaction_reactionId_fkey" FOREIGN KEY ("reactionId") REFERENCES "Reaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

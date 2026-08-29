import "server-only";

import { StoryStatus } from "@prisma/client";
import { db } from "@/lib/db";

export async function upsertStoryComment(storyCode: string, userId: string, content: string) {
  const story = await db.story.findUnique({
    where: { storyCode },
    select: { id: true, status: true, currentRevisionId: true },
  });

  if (!story || story.status !== StoryStatus.PUBLISHED || !story.currentRevisionId) {
    throw new Error("Esta historia no está disponible para comentar.");
  }

  return db.storyComment.upsert({
    where: { storyId_userId: { storyId: story.id, userId } },
    create: {
      storyId: story.id,
      storyRevisionId: story.currentRevisionId,
      userId,
      content,
    },
    update: {
      storyRevisionId: story.currentRevisionId,
      content,
    },
    select: { id: true },
  });
}

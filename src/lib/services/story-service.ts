import "server-only";

import { Prisma, StoryStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { StoryInput, writingTimeFromInput } from "@/lib/validators";

async function nextStoryCode(tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<{ value: bigint }[]>`SELECT nextval('story_code_seq') AS value`;
  return `HIS-${rows[0].value.toString().padStart(4, "0")}`;
}

function revisionData(input: StoryInput, createdById: string) {
  return {
    title: input.title,
    content: input.content,
    word1: input.word1,
    word2: input.word2,
    emotionWord: input.emotionWord,
    writingTimeSeconds: writingTimeFromInput(input),
    source: input.source,
    promptProviderUserId: input.promptProviderUserId,
    promptProviderName: null,
    notes: input.notes,
    createdById,
  };
}

export function createStory(input: StoryInput, createdById: string) {
  return db.$transaction(async (tx) => {
    await requirePromptProvider(tx, input.promptProviderUserId);
    const story = await tx.story.create({
      data: { storyCode: await nextStoryCode(tx), createdById },
    });
    const revision = await tx.storyRevision.create({
      data: { storyId: story.id, version: 1, ...revisionData(input, createdById) },
    });
    return tx.story.update({ where: { id: story.id }, data: { currentRevisionId: revision.id } });
  });
}

export function reviseStory(storyCode: string, input: StoryInput, createdById: string) {
  return db.$transaction(async (tx) => {
    await requirePromptProvider(tx, input.promptProviderUserId);
    const story = await tx.story.findUniqueOrThrow({ where: { storyCode }, include: { revisions: true } });
    if (story.status === StoryStatus.ARCHIVED) throw new Error("No se puede editar una historia archivada.");
    const version = Math.max(...story.revisions.map((revision) => revision.version), 0) + 1;
    const revision = await tx.storyRevision.create({
      data: { storyId: story.id, version, ...revisionData(input, createdById) },
    });
    return tx.story.update({ where: { id: story.id }, data: { currentRevisionId: revision.id } });
  });
}

async function requirePromptProvider(tx: Prisma.TransactionClient, userId: string) {
  const provider = await tx.user.findFirst({ where: { id: userId, role: UserRole.READER }, select: { id: true } });
  if (!provider) throw new Error("Elige como proveedor a un lector registrado.");
}

export async function setStoryStatus(storyCode: string, status: StoryStatus) {
  const story = await db.story.findUniqueOrThrow({ where: { storyCode } });
  if (status === StoryStatus.PUBLISHED && !story.currentRevisionId) throw new Error("La historia no tiene contenido.");
  return db.story.update({
    where: { storyCode },
    data: {
      status,
      publishedAt: status === StoryStatus.PUBLISHED ? story.publishedAt ?? new Date() : story.publishedAt,
      archivedAt: status === StoryStatus.ARCHIVED ? new Date() : null,
    },
  });
}

export async function safelyDeleteStory(storyCode: string) {
  const story = await db.story.findUniqueOrThrow({
    where: { storyCode },
    include: { _count: { select: { feedback: true } } },
  });
  if (story.status === StoryStatus.DRAFT && !story.publishedAt && story._count.feedback === 0) {
    await db.$transaction(async (tx) => {
      await tx.story.update({ where: { id: story.id }, data: { currentRevisionId: null } });
      await tx.story.delete({ where: { id: story.id } });
    });
    return "deleted" as const;
  }
  await setStoryStatus(storyCode, StoryStatus.ARCHIVED);
  return "archived" as const;
}

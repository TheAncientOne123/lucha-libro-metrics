import "server-only";

import { Prisma, StoryPromptType, StoryRequestStatus, StoryStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { StoryInput, writingTimeFromInput } from "@/lib/validators";

async function nextStoryCode(tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<{ value: bigint }[]>`SELECT nextval('story_code_seq') AS value`;
  return `HIS-${rows[0].value.toString().padStart(4, "0")}`;
}

function revisionData(input: StoryInput, createdById: string) {
  const prompt = input.promptType === StoryPromptType.LEGACY_WORDS_EMOTION
    ? { word1: input.word1, word2: input.word2, place: null, objectWord: null }
    : { word1: null, word2: null, place: input.place, objectWord: input.objectWord };

  return {
    title: input.title,
    content: input.content,
    promptType: input.promptType,
    ...prompt,
    emotionWord: input.emotionWord,
    writingTimeSeconds: writingTimeFromInput(input),
    source: input.source,
    promptProviderUserId: input.promptProviderUserId,
    promptProviderName: null,
    notes: input.notes,
    createdById,
  };
}

export function createStory(input: StoryInput, createdById: string, storyRequestId?: string) {
  return db.$transaction(async (tx) => {
    await requirePromptProvider(tx, input.promptProviderUserId);
    const request = storyRequestId
      ? await tx.storyRequest.findUnique({ where: { id: storyRequestId } })
      : null;
    if (storyRequestId && !request) throw new Error("La petición no existe.");
    if (request) {
      if (request.status !== StoryRequestStatus.PENDING) throw new Error("La petición ya fue atendida o descartada.");
      if (request.requesterId !== input.promptProviderUserId) throw new Error("El proveedor debe ser el lector que envió la petición.");
      if (input.promptType !== StoryPromptType.PLACE_OBJECT_EMOTION
        || input.place !== request.place
        || input.objectWord !== request.objectWord
        || input.emotionWord !== request.emotionWord) {
        throw new Error("El prompt debe coincidir con la petición original.");
      }
    }
    const story = await tx.story.create({
      data: { storyCode: await nextStoryCode(tx), createdById },
    });
    const revision = await tx.storyRevision.create({
      data: { storyId: story.id, version: 1, ...revisionData(input, createdById) },
    });
    if (request) {
      const fulfilled = await tx.storyRequest.updateMany({
        where: { id: request.id, status: StoryRequestStatus.PENDING, storyId: null },
        data: { status: StoryRequestStatus.FULFILLED, storyId: story.id, resolvedAt: new Date() },
      });
      if (fulfilled.count !== 1) throw new Error("La petición fue atendida por otra operación.");
    }
    return tx.story.update({ where: { id: story.id }, data: { currentRevisionId: revision.id } });
  });
}

export function reviseStory(storyCode: string, input: StoryInput, createdById: string) {
  return db.$transaction(async (tx) => {
    await requirePromptProvider(tx, input.promptProviderUserId);
    const story = await tx.story.findUniqueOrThrow({ where: { storyCode }, include: { revisions: true } });
    if (story.status === StoryStatus.ARCHIVED) throw new Error("No se puede editar una historia archivada.");
    const currentRevision = story.revisions.find((revision) => revision.id === story.currentRevisionId);
    if (!currentRevision || currentRevision.promptType !== input.promptType) {
      throw new Error("No se puede cambiar el tipo de prompt de una historia existente.");
    }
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
    include: { request: { select: { id: true } }, _count: { select: { feedback: true, comments: true } } },
  });
  if (story.status === StoryStatus.DRAFT && !story.publishedAt && !story.request && story._count.feedback === 0 && story._count.comments === 0) {
    await db.$transaction(async (tx) => {
      await tx.story.update({ where: { id: story.id }, data: { currentRevisionId: null } });
      await tx.story.delete({ where: { id: story.id } });
    });
    return "deleted" as const;
  }
  await setStoryStatus(storyCode, StoryStatus.ARCHIVED);
  return "archived" as const;
}

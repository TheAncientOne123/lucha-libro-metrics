import { PrismaClient, StoryPromptType, StorySource, StoryStatus, UserColor, UserRole } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/password";
import { upsertStoryComment } from "@/lib/services/comment-service";
import { createStoryRequest } from "@/lib/services/story-request-service";
import { createStory, reviseStory, setStoryStatus } from "@/lib/services/story-service";
import { updateOwnProfileColor, updateReader } from "@/lib/services/user-service";

const prisma = new PrismaClient();
let adminId: string;
let readerId: string;
let storyCode: string;

const storyInput = {
  promptType: StoryPromptType.PLACE_OBJECT_EMOTION,
  title: "Historia test",
  content: "Contenido real de la historia.",
  place: "Estación",
  objectWord: "paraguas",
  emotionWord: "alegría",
  writingMinutes: 5,
  writingSeconds: 0,
  source: StorySource.COMPETITION,
  promptProviderUserId: "",
  notes: null,
};

beforeAll(async () => {
  await prisma.$transaction([prisma.feedbackReaction.deleteMany(), prisma.storyFeedback.deleteMany(), prisma.storyComment.deleteMany(), prisma.storyRequest.deleteMany(), prisma.story.updateMany({ data: { currentRevisionId: null } }), prisma.storyRevision.deleteMany(), prisma.story.deleteMany(), prisma.session.deleteMany(), prisma.loginThrottle.deleteMany(), prisma.user.deleteMany(), prisma.reaction.deleteMany()]);
  const passwordHash = await hashPassword("integration-password");
  const admin = await prisma.user.create({ data: { name: "Admin test", username: "admin_test", passwordHash, role: UserRole.ADMIN } });
  const reader = await prisma.user.create({ data: { name: "Reader test", username: "reader_test", passwordHash, role: UserRole.READER } });
  adminId = admin.id;
  readerId = reader.id;
});

afterAll(async () => prisma.$disconnect());

describe("flujo de dominio con PostgreSQL", () => {
  it("convierte una petición en historia y conserva al lector proponente", async () => {
    const prompt = { place: "Biblioteca", objectWord: "reloj", emotionWord: "intriga" };
    const request = await createStoryRequest(readerId, prompt);
    const story = await createStory({ ...storyInput, ...prompt, promptProviderUserId: readerId }, adminId, request.id);
    const storedRequest = await prisma.storyRequest.findUniqueOrThrow({ where: { id: request.id } });
    const revision = await prisma.storyRevision.findUniqueOrThrow({ where: { id: story.currentRevisionId! } });
    expect(storedRequest).toMatchObject({ status: "FULFILLED", storyId: story.id, requesterId: readerId });
    expect(revision.promptProviderUserId).toBe(readerId);
  });

  it("crea una historia con lugar, objeto y código estable", async () => {
    const story = await createStory({ ...storyInput, promptProviderUserId: readerId }, adminId);
    storyCode = story.storyCode;
    expect(storyCode).toMatch(/^HIS-\d{4,}$/);
    await setStoryStatus(storyCode, StoryStatus.PUBLISHED);
    const stored = await prisma.story.findUniqueOrThrow({ where: { storyCode }, include: { currentRevision: true } });
    expect(stored.currentRevision).toMatchObject({ promptType: StoryPromptType.PLACE_OBJECT_EMOTION, place: "Estación", objectWord: "paraguas", word1: null, word2: null, promptProviderUserId: readerId });
  });

  it("crea revisiones sin cambiar el código", async () => {
    const before = await prisma.story.findUniqueOrThrow({ where: { storyCode } });
    await reviseStory(storyCode, { ...storyInput, title: "Historia revisada", place: "Andén", writingMinutes: 4, writingSeconds: 30, promptProviderUserId: readerId }, adminId);
    const after = await prisma.story.findUniqueOrThrow({ where: { storyCode }, include: { revisions: true } });
    expect(after.id).toBe(before.id);
    expect(after.revisions).toHaveLength(2);
  });

  it("mantiene un solo comentario editable por lector e historia", async () => {
    const first = await upsertStoryComment(storyCode, readerId, "La escena de la estación orienta con claridad la lectura y fortalecería un poco más la decisión final.");
    await reviseStory(storyCode, { ...storyInput, title: "Tercera revisión", place: "Terminal", promptProviderUserId: readerId }, adminId);
    const updated = await upsertStoryComment(storyCode, readerId, "La nueva ubicación vuelve más concreta la tensión; desarrollaría un poco más la reacción del personaje al final.");
    const stored = await prisma.storyComment.findUniqueOrThrow({ where: { id: first.id } });
    const story = await prisma.story.findUniqueOrThrow({ where: { storyCode } });
    expect(updated.id).toBe(first.id);
    expect(stored.storyRevisionId).toBe(story.currentRevisionId);
    expect(await prisma.storyComment.count({ where: { storyId: stored.storyId, userId: readerId } })).toBe(1);
  });

  it("impide comentar una historia despublicada", async () => {
    await setStoryStatus(storyCode, StoryStatus.DRAFT);
    await expect(upsertStoryComment(storyCode, readerId, "Este comentario tiene longitud suficiente pero la historia ya no está publicada.")).rejects.toThrow("disponible");
    await setStoryStatus(storyCode, StoryStatus.PUBLISHED);
  });

  it("permite al lector cambiar el color de sus tarjetas", async () => {
    await updateOwnProfileColor(readerId, UserColor.SKY);
    const reader = await prisma.user.findUniqueOrThrow({ where: { id: readerId } });
    expect(reader.profileColor).toBe(UserColor.SKY);
  });

  it("desactivar un lector invalida sus sesiones", async () => {
    await prisma.session.create({ data: { tokenHash: "a".repeat(64), userId: readerId, expiresAt: new Date(Date.now() + 60_000) } });
    await updateReader(readerId, { name: "Reader test", username: "reader_test", isActive: false });
    expect(await prisma.session.count({ where: { userId: readerId } })).toBe(0);
  });
});

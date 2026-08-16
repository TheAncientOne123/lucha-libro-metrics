import { PrismaClient, StorySource, StoryStatus, UserRole } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/password";
import { createStory, reviseStory, setStoryStatus } from "@/lib/services/story-service";
import { upsertFeedback } from "@/lib/services/feedback-service";
import { updateReader } from "@/lib/services/user-service";

const prisma = new PrismaClient();
let adminId: string;
let readerId: string;
let storyCode: string;

beforeAll(async () => {
  await prisma.$transaction([prisma.feedbackReaction.deleteMany(), prisma.storyFeedback.deleteMany(), prisma.story.updateMany({ data: { currentRevisionId: null } }), prisma.storyRevision.deleteMany(), prisma.story.deleteMany(), prisma.session.deleteMany(), prisma.loginThrottle.deleteMany(), prisma.user.deleteMany(), prisma.reaction.deleteMany()]);
  const passwordHash = await hashPassword("integration-password");
  const admin = await prisma.user.create({ data: { name: "Admin test", username: "admin_test", passwordHash, role: UserRole.ADMIN } });
  const reader = await prisma.user.create({ data: { name: "Reader test", username: "reader_test", passwordHash, role: UserRole.READER } });
  adminId = admin.id; readerId = reader.id;
  await prisma.reaction.createMany({ data: [{ code: "JOY", label: "Alegría", displayOrder: 1 }, { code: "OTHER", label: "Otra", displayOrder: 2 }] });
});

afterAll(async () => prisma.$disconnect());

describe("flujo de dominio con PostgreSQL", () => {
  it("crea una historia con código estable y la publica", async () => {
    const story = await createStory({ title: "Historia test", content: "Contenido real de la historia.", word1: "uno", word2: "dos", emotionWord: "alegría", writingMinutes: 5, writingSeconds: 0, source: StorySource.COMPETITION, promptProviderUserId: readerId, notes: null }, adminId);
    storyCode = story.storyCode;
    expect(storyCode).toMatch(/^HIS-\d{4,}$/);
    const published = await setStoryStatus(storyCode, StoryStatus.PUBLISHED);
    expect(published.publishedAt).toBeInstanceOf(Date);
    const stored = await prisma.story.findUniqueOrThrow({ where: { storyCode }, include: { currentRevision: true } });
    expect(stored.currentRevision?.promptProviderUserId).toBe(readerId);
  });

  it("crea revisiones sin cambiar el código", async () => {
    const before = await prisma.story.findUniqueOrThrow({ where: { storyCode } });
    await reviseStory(storyCode, { title: "Historia revisada", content: "Nuevo contenido.", word1: "uno", word2: "dos", emotionWord: "alegría", writingMinutes: 4, writingSeconds: 30, source: StorySource.COMPETITION, promptProviderUserId: readerId, notes: null }, adminId);
    const after = await prisma.story.findUniqueOrThrow({ where: { storyCode }, include: { revisions: true } });
    expect(after.id).toBe(before.id); expect(after.revisions).toHaveLength(2);
  });

  it("hace upsert de una sola evaluación y mantiene la revisión evaluada", async () => {
    const joy = await prisma.reaction.findUniqueOrThrow({ where: { code: "JOY" } });
    const input = { overallRating: 4, clarityRating: 5, interestRating: 4, wordIntegrationRating: 3, emotionClarityRating: 5, reactionIds: [joy.id], otherReactionId: null, otherText: null, likedMost: "El final", improvementSuggestion: null, additionalFeedback: null };
    const first = await upsertFeedback(storyCode, readerId, input);
    const updated = await upsertFeedback(storyCode, readerId, { ...input, overallRating: 5 });
    expect(updated.id).toBe(first.id); expect(updated.storyRevisionId).toBe(first.storyRevisionId);
    expect(await prisma.storyFeedback.count({ where: { storyId: first.storyId, userId: readerId } })).toBe(1);
  });

  it("requiere descripción al seleccionar Otra", async () => {
    const other = await prisma.reaction.findUniqueOrThrow({ where: { code: "OTHER" } });
    await expect(upsertFeedback(storyCode, readerId, { overallRating: 4, clarityRating: 4, interestRating: 4, wordIntegrationRating: 4, emotionClarityRating: 4, reactionIds: [other.id], otherReactionId: other.id, otherText: null, likedMost: null, improvementSuggestion: null, additionalFeedback: null })).rejects.toThrow("Describe");
  });

  it("desactivar un lector invalida sus sesiones", async () => {
    await prisma.session.create({ data: { tokenHash: "a".repeat(64), userId: readerId, expiresAt: new Date(Date.now() + 60_000) } });
    await updateReader(readerId, { name: "Reader test", username: "reader_test", isActive: false });
    expect(await prisma.session.count({ where: { userId: readerId } })).toBe(0);
  });
});

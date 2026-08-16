import { StorySource } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { feedbackSchema, storySchema, usernameSchema } from "@/lib/validators";

describe("validaciones", () => {
  it("normaliza usernames", () => expect(usernameSchema.parse(" Mau_01 ")).toBe("mau_01"));
  it("rechaza tiempos mayores a cinco minutos", () => expect(storySchema.safeParse({ title: "x", content: "x", word1: "a", word2: "b", emotionWord: "c", writingMinutes: 5, writingSeconds: 1, source: StorySource.FRIENDS, promptProviderUserId: "11111111-1111-4111-8111-111111111111" }).success).toBe(false));
  it("exige un proveedor registrado", () => expect(storySchema.safeParse({ title: "x", content: "x", word1: "a", word2: "b", emotionWord: "c", writingMinutes: 5, writingSeconds: 0, source: StorySource.FRIENDS, promptProviderUserId: "" }).success).toBe(false));
  it("requiere texto para Otra", () => expect(feedbackSchema.safeParse({ overallRating: 4, clarityRating: 4, interestRating: 4, wordIntegrationRating: 4, emotionClarityRating: 4, reactionIds: ["11111111-1111-4111-8111-111111111111"], otherReactionId: "11111111-1111-4111-8111-111111111111" }).success).toBe(false));
});

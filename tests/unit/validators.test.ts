import { StoryPromptType, StorySource, UserColor } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { commentSchema, profileColorSchema, storyRequestSchema, storySchema, usernameSchema } from "@/lib/validators";

const commonStory = {
  title: "Historia",
  content: "Contenido",
  emotionWord: "curiosidad",
  writingMinutes: 5,
  writingSeconds: 0,
  source: StorySource.FRIENDS,
  promptProviderUserId: "11111111-1111-4111-8111-111111111111",
};

describe("validaciones", () => {
  it("normaliza usernames", () => expect(usernameSchema.parse(" Mau_01 ")).toBe("mau_01"));
  it("acepta el prompt nuevo con lugar y objeto", () => expect(storySchema.safeParse({ ...commonStory, promptType: StoryPromptType.PLACE_OBJECT_EMOTION, place: "Biblioteca", objectWord: "reloj" }).success).toBe(true));
  it("conserva el formato histórico de dos palabras", () => expect(storySchema.safeParse({ ...commonStory, promptType: StoryPromptType.LEGACY_WORDS_EMOTION, word1: "nube", word2: "llave" }).success).toBe(true));
  it("rechaza tiempos mayores a cinco minutos", () => expect(storySchema.safeParse({ ...commonStory, promptType: StoryPromptType.PLACE_OBJECT_EMOTION, place: "Biblioteca", objectWord: "reloj", writingSeconds: 1 }).success).toBe(false));
  it("exige un proveedor registrado", () => expect(storySchema.safeParse({ ...commonStory, promptType: StoryPromptType.PLACE_OBJECT_EMOTION, place: "Biblioteca", objectWord: "reloj", promptProviderUserId: "" }).success).toBe(false));
  it("exige comentarios desarrollados", () => expect(commentSchema.safeParse({ content: "Muy buena" }).success).toBe(false));
  it("valida peticiones con lugar, objeto y emoción", () => expect(storyRequestSchema.safeParse({ place: "Biblioteca", objectWord: "reloj", emotionWord: "intriga" }).success).toBe(true));
  it("rechaza peticiones incompletas", () => expect(storyRequestSchema.safeParse({ place: "", objectWord: "reloj", emotionWord: "intriga" }).success).toBe(false));
  it("acepta únicamente colores de la paleta", () => {
    expect(profileColorSchema.safeParse(UserColor.SKY).success).toBe(true);
    expect(profileColorSchema.safeParse("#ffffff").success).toBe(false);
  });
});

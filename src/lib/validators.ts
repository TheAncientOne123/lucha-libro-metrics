import { StoryPromptType, StorySource, UserColor } from "@prisma/client";
import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => value || null);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Usa al menos 3 caracteres.")
  .max(32)
  .regex(/^[a-z0-9._-]+$/, "Usa letras minúsculas, números, punto, guion o guion bajo.");

export const passwordSchema = z
  .string()
  .min(12, "La contraseña debe tener al menos 12 caracteres.")
  .max(128);

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1),
});

export const userSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(100),
  username: usernameSchema,
  password: passwordSchema,
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  username: usernameSchema,
  isActive: z.boolean(),
});

export const profileColorSchema = z.nativeEnum(UserColor);

const storyFields = {
  title: z.string().trim().min(1, "El título es obligatorio.").max(160),
  emotionWord: z.string().trim().min(1, "La emoción es obligatoria.").max(80),
  content: z.string().trim().min(1, "La historia no puede estar vacía.").max(50_000),
  writingMinutes: z.coerce.number().int().min(0).max(5).nullable(),
  writingSeconds: z.coerce.number().int().min(0).max(59).nullable(),
  source: z.nativeEnum(StorySource).nullable(),
  promptProviderUserId: z.string().uuid("Elige un lector registrado."),
  notes: optionalText(5_000),
};

export const storySchema = z
  .discriminatedUnion("promptType", [
    z.object({
      ...storyFields,
      promptType: z.literal(StoryPromptType.LEGACY_WORDS_EMOTION),
      word1: z.string().trim().min(1, "La primera palabra es obligatoria.").max(80),
      word2: z.string().trim().min(1, "La segunda palabra es obligatoria.").max(80),
    }),
    z.object({
      ...storyFields,
      promptType: z.literal(StoryPromptType.PLACE_OBJECT_EMOTION),
      place: z.string().trim().min(1, "El lugar es obligatorio.").max(120),
      objectWord: z.string().trim().min(1, "El objeto es obligatorio.").max(80),
    }),
  ])
  .refine(
    (value) => {
      if (value.writingMinutes == null && value.writingSeconds == null) return true;
      return (value.writingMinutes ?? 0) * 60 + (value.writingSeconds ?? 0) <= 300;
    },
    { message: "El tiempo no puede superar 05:00.", path: ["writingMinutes"] },
  );

export type StoryInput = z.infer<typeof storySchema>;

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(30, "Escribe al menos 30 caracteres para desarrollar la idea.")
    .max(3_000, "El comentario no puede superar 3000 caracteres."),
});

export const storyRequestSchema = z.object({
  place: z.string().trim().min(1, "El lugar es obligatorio.").max(120),
  objectWord: z.string().trim().min(1, "El objeto es obligatorio.").max(80),
  emotionWord: z.string().trim().min(1, "La emoción es obligatoria.").max(80),
});

export type StoryRequestInput = z.infer<typeof storyRequestSchema>;

export function writingTimeFromInput(input: StoryInput) {
  if (input.writingMinutes == null && input.writingSeconds == null) return null;
  return (input.writingMinutes ?? 0) * 60 + (input.writingSeconds ?? 0);
}

export function formBoolean(value: FormDataEntryValue | null) {
  return value === "on" || value === "true" || value === "1";
}

export function nullableNumber(value: FormDataEntryValue | null) {
  if (value == null || value === "") return null;
  return value;
}

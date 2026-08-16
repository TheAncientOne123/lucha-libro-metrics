import { StorySource } from "@prisma/client";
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

export const storySchema = z
  .object({
    title: z.string().trim().min(1, "El título es obligatorio.").max(160),
    word1: z.string().trim().min(1, "La primera palabra es obligatoria.").max(80),
    word2: z.string().trim().min(1, "La segunda palabra es obligatoria.").max(80),
    emotionWord: z.string().trim().min(1, "La emoción es obligatoria.").max(80),
    content: z.string().trim().min(1, "La historia no puede estar vacía.").max(50_000),
    writingMinutes: z.coerce.number().int().min(0).max(5).nullable(),
    writingSeconds: z.coerce.number().int().min(0).max(59).nullable(),
    source: z.nativeEnum(StorySource).nullable(),
    promptProviderUserId: z.string().uuid("Elige un lector registrado."),
    notes: optionalText(5_000),
  })
  .refine(
    (value) => {
      if (value.writingMinutes == null && value.writingSeconds == null) return true;
      return (value.writingMinutes ?? 0) * 60 + (value.writingSeconds ?? 0) <= 300;
    },
    { message: "El tiempo no puede superar 05:00.", path: ["writingMinutes"] },
  );

const rating = z.coerce.number().int().min(1).max(5);

export const feedbackSchema = z
  .object({
    overallRating: rating,
    clarityRating: rating,
    interestRating: rating,
    wordIntegrationRating: rating,
    emotionClarityRating: rating,
    reactionIds: z.array(z.string().uuid()).max(15),
    otherReactionId: z.string().uuid().nullable(),
    otherText: optionalText(200),
    likedMost: optionalText(5_000),
    improvementSuggestion: optionalText(5_000),
    additionalFeedback: optionalText(5_000),
  })
  .superRefine((value, context) => {
    if (value.otherReactionId && value.reactionIds.includes(value.otherReactionId) && !value.otherText) {
      context.addIssue({ code: "custom", path: ["otherText"], message: "Describe la otra reacción." });
    }
  });

export type StoryInput = z.infer<typeof storySchema>;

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

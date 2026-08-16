"use server";

import { revalidatePath } from "next/cache";
import { requireReader } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { db } from "@/lib/db";
import { upsertFeedback } from "@/lib/services/feedback-service";
import { feedbackSchema } from "@/lib/validators";

export async function upsertFeedbackAction(
  storyCode: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const reader = await requireReader();
  const other = await db.reaction.findUnique({ where: { code: "OTHER" } });
  const parsed = feedbackSchema.safeParse({
    ...Object.fromEntries(formData),
    reactionIds: formData.getAll("reactionIds").map(String),
    otherReactionId: other?.id ?? null,
  });
  if (!parsed.success) return validationState(parsed.error);
  try {
    await upsertFeedback(storyCode, reader.id, parsed.data);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No fue posible guardar." };
  }
  revalidatePath(`/stories/${storyCode}`);
  revalidatePath("/stories");
  revalidatePath(`/admin/stories/${storyCode}/analytics`);
  return { ok: true, message: "Tu retroalimentación se guardó correctamente." };
}

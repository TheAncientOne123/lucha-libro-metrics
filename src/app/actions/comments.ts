"use server";

import { revalidatePath } from "next/cache";
import { requireReader } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { upsertStoryComment } from "@/lib/services/comment-service";
import { commentSchema } from "@/lib/validators";

export async function upsertCommentAction(
  storyCode: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const reader = await requireReader();
  const parsed = commentSchema.safeParse({ content: formData.get("content") });
  if (!parsed.success) return validationState(parsed.error);

  try {
    await upsertStoryComment(storyCode, reader.id, parsed.data.content);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "No fue posible publicar el comentario.",
    };
  }

  revalidatePath(`/stories/${storyCode}`);
  revalidatePath("/stories");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/feedback");
  revalidatePath("/admin/analytics");
  revalidatePath(`/admin/stories/${storyCode}/analytics`);
  return { ok: true, message: "Tu comentario se publicó correctamente." };
}

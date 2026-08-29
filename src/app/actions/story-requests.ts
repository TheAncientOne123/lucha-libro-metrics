"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireReader } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { createStoryRequest, declineStoryRequest, reopenStoryRequest } from "@/lib/services/story-request-service";
import { storyRequestSchema } from "@/lib/validators";

const requestIdSchema = z.string().uuid();

export async function createStoryRequestAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const reader = await requireReader();
  const parsed = storyRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationState(parsed.error);

  try {
    await createStoryRequest(reader.id, parsed.data);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No fue posible enviar la petición." };
  }

  revalidatePath("/admin/requests");
  revalidatePath("/admin/dashboard");
  redirect("/requests?sent=1");
}

export async function declineStoryRequestAction(requestId: string) {
  await requireAdmin();
  const parsedId = requestIdSchema.safeParse(requestId);
  if (!parsedId.success) throw new Error("Petición inválida.");
  await declineStoryRequest(parsedId.data);
  revalidatePath("/admin/requests");
  revalidatePath("/admin/dashboard");
  revalidatePath("/requests");
}

export async function reopenStoryRequestAction(requestId: string) {
  await requireAdmin();
  const parsedId = requestIdSchema.safeParse(requestId);
  if (!parsedId.success) throw new Error("Petición inválida.");
  await reopenStoryRequest(parsedId.data);
  revalidatePath("/admin/requests");
  revalidatePath("/admin/dashboard");
  revalidatePath("/requests");
}

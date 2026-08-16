"use server";

import { StorySource, StoryStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { createStory, reviseStory, safelyDeleteStory, setStoryStatus } from "@/lib/services/story-service";
import { nullableNumber, storySchema } from "@/lib/validators";

function parseStoryForm(formData: FormData) {
  const sourceValue = formData.get("source");
  return storySchema.safeParse({
    ...Object.fromEntries(formData),
    writingMinutes: nullableNumber(formData.get("writingMinutes")),
    writingSeconds: nullableNumber(formData.get("writingSeconds")),
    source: sourceValue && Object.values(StorySource).includes(sourceValue as StorySource) ? sourceValue : null,
  });
}

export async function createStoryAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = parseStoryForm(formData);
  if (!parsed.success) return validationState(parsed.error);
  let story;
  try {
    story = await createStory(parsed.data, admin.id);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No fue posible crear la historia." };
  }
  redirect(`/admin/stories/${story.storyCode}/edit?created=1`);
}

export async function reviseStoryAction(storyCode: string, _state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = parseStoryForm(formData);
  if (!parsed.success) return validationState(parsed.error);
  try {
    await reviseStory(storyCode, parsed.data, admin.id);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No fue posible guardar la revisión." };
  }
  revalidatePath(`/admin/stories/${storyCode}/edit`);
  revalidatePath("/admin/stories");
  return { ok: true, message: "Nueva revisión guardada." };
}

export async function changeStoryStatusAction(storyCode: string, status: StoryStatus) {
  await requireAdmin();
  await setStoryStatus(storyCode, status);
  revalidatePath("/admin/stories");
  revalidatePath(`/admin/stories/${storyCode}/edit`);
  revalidatePath("/stories");
}

export async function deleteStoryAction(storyCode: string) {
  await requireAdmin();
  await safelyDeleteStory(storyCode);
  redirect("/admin/stories");
}

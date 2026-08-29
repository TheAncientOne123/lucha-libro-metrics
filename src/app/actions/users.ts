"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireReader } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { createReader, resetReaderPassword, updateOwnProfileColor, updateReader } from "@/lib/services/user-service";
import { formBoolean, passwordSchema, profileColorSchema, updateUserSchema, userSchema } from "@/lib/validators";

export async function updateOwnColorAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const reader = await requireReader();
  const parsed = profileColorSchema.safeParse(formData.get("profileColor"));
  if (!parsed.success) return validationState(parsed.error);
  await updateOwnProfileColor(reader.id, parsed.data);
  revalidatePath("/profile");
  revalidatePath("/stories");
  return { ok: true, message: "Color actualizado." };
}

export async function createUserAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = userSchema.safeParse({ ...Object.fromEntries(formData), isActive: formBoolean(formData.get("isActive")) });
  if (!parsed.success) return validationState(parsed.error);
  try {
    await createReader(parsed.data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Ese username ya está en uso." };
    }
    throw error;
  }
  redirect("/admin/users?created=1");
}

export async function updateUserAction(id: string, _state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = updateUserSchema.safeParse({ ...Object.fromEntries(formData), isActive: formBoolean(formData.get("isActive")) });
  if (!parsed.success) return validationState(parsed.error);
  try {
    await updateReader(id, parsed.data);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Ese username ya está en uso." };
    }
    throw error;
  }
  revalidatePath(`/admin/users/${id}`);
  revalidatePath("/admin/users");
  return { ok: true, message: "Usuario actualizado." };
}

export async function resetPasswordAction(id: string, _state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) return validationState(parsed.error);
  await resetReaderPassword(id, parsed.data);
  return { ok: true, message: "Contraseña restablecida. Las sesiones anteriores fueron cerradas." };
}

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { deleteCurrentSession, requireUser } from "@/lib/auth";
import { ActionState, validationState } from "@/lib/action-state";
import { loginWithPassword } from "@/lib/services/auth-service";
import { changeOwnPassword } from "@/lib/services/user-service";
import { loginSchema, passwordSchema } from "@/lib/validators";

export async function loginAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationState(parsed.error);
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const user = await loginWithPassword(parsed.data.username, parsed.data.password, ip);
  if (!user) return { ok: false, message: "Usuario o contraseña incorrectos, o acceso temporalmente bloqueado." };
  redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/stories");
}

export async function logoutAction() {
  await deleteCurrentSession();
  redirect("/login");
}

export async function changePasswordAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const currentPassword = String(formData.get("currentPassword") || "");
  const next = passwordSchema.safeParse(formData.get("newPassword"));
  if (!next.success) return validationState(next.error);
  if (!(await changeOwnPassword(user.id, currentPassword, next.data))) {
    return { ok: false, message: "La contraseña actual no es correcta." };
  }
  await deleteCurrentSession();
  redirect("/login?passwordChanged=1");
}

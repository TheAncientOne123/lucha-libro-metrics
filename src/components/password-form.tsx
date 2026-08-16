"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/app/actions/auth";
import { initialActionState } from "@/lib/action-state";
import { FormMessage, SubmitButton } from "@/components/form-controls";

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initialActionState);
  return (
    <form action={action} className="card max-w-xl space-y-4 p-6">
      <FormMessage state={state} />
      <div><label className="label" htmlFor="currentPassword">Contraseña actual</label><input className="input" type="password" id="currentPassword" name="currentPassword" required /></div>
      <div><label className="label" htmlFor="newPassword">Nueva contraseña</label><input className="input" type="password" id="newPassword" name="newPassword" minLength={12} required /><p className="muted mt-1">Mínimo 12 caracteres.</p></div>
      <SubmitButton>Cambiar contraseña</SubmitButton>
    </form>
  );
}

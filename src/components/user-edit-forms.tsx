"use client";

import { useActionState } from "react";
import { resetPasswordAction, updateUserAction } from "@/app/actions/users";
import { initialActionState } from "@/lib/action-state";
import { FormMessage, SubmitButton } from "@/components/form-controls";

export function UserEditForm({ user }: { user: { id: string; name: string; username: string; isActive: boolean } }) {
  const [state, action] = useActionState(updateUserAction.bind(null, user.id), initialActionState);
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-lg font-bold">Datos de la cuenta</h2><FormMessage state={state} />
      <div><label className="label" htmlFor="name">Nombre</label><input className="input" id="name" name="name" defaultValue={user.name} required /></div>
      <div><label className="label" htmlFor="username">Username</label><input className="input" id="username" name="username" defaultValue={user.username} required /></div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="isActive" defaultChecked={user.isActive} /> Cuenta activa</label>
      <SubmitButton>Guardar usuario</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ userId }: { userId: string }) {
  const [state, action] = useActionState(resetPasswordAction.bind(null, userId), initialActionState);
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-lg font-bold">Restablecer contraseña</h2><FormMessage state={state} />
      <div><label className="label" htmlFor="password">Nueva contraseña</label><input className="input" id="password" name="password" type="password" minLength={12} required /><p className="muted mt-1">Esto cerrará todas las sesiones del lector.</p></div>
      <SubmitButton>Restablecer</SubmitButton>
    </form>
  );
}

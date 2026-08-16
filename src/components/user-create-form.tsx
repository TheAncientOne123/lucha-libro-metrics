"use client";

import { useActionState } from "react";
import { createUserAction } from "@/app/actions/users";
import { initialActionState } from "@/lib/action-state";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";

export function UserCreateForm() {
  const [state, action] = useActionState(createUserAction, initialActionState);
  return (
    <form action={action} className="card max-w-2xl space-y-5 p-6">
      <FormMessage state={state} />
      <div><label className="label" htmlFor="name">Nombre</label><input className="input" id="name" name="name" required /><FieldError errors={state.fieldErrors?.name} /></div>
      <div><label className="label" htmlFor="username">Username</label><input className="input" id="username" name="username" autoCapitalize="none" required /><FieldError errors={state.fieldErrors?.username} /></div>
      <div><label className="label" htmlFor="password">Contraseña inicial</label><input className="input" id="password" name="password" type="password" minLength={12} required /><FieldError errors={state.fieldErrors?.password} /><p className="muted mt-1">No podrá consultarse después de guardar.</p></div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="isActive" defaultChecked /> Cuenta activa</label>
      <SubmitButton>Crear lector</SubmitButton>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { initialActionState } from "@/lib/action-state";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, initialActionState);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <div>
        <label className="label" htmlFor="username">Usuario</label>
        <input className="input" id="username" name="username" autoComplete="username" required />
        <FieldError errors={state.fieldErrors?.username} />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        <FieldError errors={state.fieldErrors?.password} />
      </div>
      <SubmitButton>Iniciar sesión</SubmitButton>
    </form>
  );
}

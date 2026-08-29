"use client";

import { useActionState } from "react";
import { createStoryRequestAction } from "@/app/actions/story-requests";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";
import { initialActionState } from "@/lib/action-state";

export function StoryRequestForm() {
  const [state, action] = useActionState(createStoryRequestAction, initialActionState);

  return (
    <form action={action} className="card space-y-5 p-6">
      <FormMessage state={state} />
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="request-place">Lugar</label>
          <input className="input" id="request-place" name="place" maxLength={120} placeholder="Ej. una estación abandonada" required />
          <FieldError errors={state.fieldErrors?.place} />
        </div>
        <div>
          <label className="label" htmlFor="request-object">Objeto</label>
          <input className="input" id="request-object" name="objectWord" maxLength={80} placeholder="Ej. una brújula" required />
          <FieldError errors={state.fieldErrors?.objectWord} />
        </div>
        <div>
          <label className="label" htmlFor="request-emotion">Emoción</label>
          <input className="input" id="request-emotion" name="emotionWord" maxLength={80} placeholder="Ej. nostalgia" required />
          <FieldError errors={state.fieldErrors?.emotionWord} />
        </div>
      </div>
      <p className="text-sm leading-6 text-stone-500">Al enviarla, el administrador recibirá una nueva petición con tu nombre y estas tres palabras.</p>
      <SubmitButton>Enviar petición</SubmitButton>
    </form>
  );
}

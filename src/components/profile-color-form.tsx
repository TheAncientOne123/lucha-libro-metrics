"use client";

import { UserColor } from "@prisma/client";
import { useActionState, useState } from "react";
import { updateOwnColorAction } from "@/app/actions/users";
import { FormMessage, SubmitButton } from "@/components/form-controls";
import { initialActionState } from "@/lib/action-state";
import { USER_COLOR_OPTIONS, userCardColorClass } from "@/lib/user-colors";

export function ProfileColorForm({ initialColor, username }: { initialColor: UserColor; username: string }) {
  const [state, action] = useActionState(updateOwnColorAction, initialActionState);
  const [selectedColor, setSelectedColor] = useState(initialColor);

  return (
    <form action={action} className="card max-w-xl space-y-5 p-6">
      <div>
        <h2 className="text-lg font-bold">Color de tus historias</h2>
        <p className="muted mt-1">Las tarjetas de las historias que propusiste usarán este color.</p>
      </div>
      <FormMessage state={state} />
      <div className={`card p-5 transition-colors ${userCardColorClass(selectedColor)}`}>
        <p className="font-serif text-xl font-bold">Vista previa</p>
        <p className="mt-2 text-sm text-stone-500">@{username}</p>
      </div>
      <fieldset>
        <legend className="label">Elige un color</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {USER_COLOR_OPTIONS.map((option) => (
            <label className={`cursor-pointer rounded-xl border p-3 text-center text-sm transition ${selectedColor === option.value ? "border-ink ring-2 ring-stone-300" : "border-stone-200 hover:border-stone-400"}`} key={option.value}>
              <input className="sr-only" type="radio" name="profileColor" value={option.value} checked={selectedColor === option.value} onChange={() => setSelectedColor(option.value)} />
              <span className={`mx-auto block h-8 w-8 rounded-full ${option.swatchClass}`} />
              <span className="mt-2 block font-semibold">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <SubmitButton>Guardar color</SubmitButton>
    </form>
  );
}

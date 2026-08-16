"use client";

import { StorySource } from "@prisma/client";
import { useActionState } from "react";
import { createStoryAction, reviseStoryAction } from "@/app/actions/stories";
import { initialActionState } from "@/lib/action-state";
import { SOURCE_LABELS } from "@/lib/constants";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";
import { PromptProviderOption, PromptProviderPicker } from "@/components/prompt-provider-picker";

type InitialStory = {
  title: string;
  word1: string;
  word2: string;
  emotionWord: string;
  content: string;
  writingTimeSeconds: number | null;
  source: StorySource | null;
  promptProviderUserId: string | null;
  notes: string | null;
};

export function StoryForm({ storyCode, initial, readers }: { storyCode?: string; initial?: InitialStory; readers: PromptProviderOption[] }) {
  const serverAction = storyCode ? reviseStoryAction.bind(null, storyCode) : createStoryAction;
  const [state, action] = useActionState(serverAction, initialActionState);
  const minutes = initial?.writingTimeSeconds == null ? 5 : Math.floor(initial.writingTimeSeconds / 60);
  const seconds = initial?.writingTimeSeconds == null ? 0 : initial.writingTimeSeconds % 60;
  return (
    <form action={action} className="card space-y-6 p-6">
      <FormMessage state={state} />
      <div><label className="label" htmlFor="title">Título</label><input className="input" id="title" name="title" defaultValue={initial?.title} required /><FieldError errors={state.fieldErrors?.title} /></div>
      <div className="grid gap-4 md:grid-cols-3">
        <div><label className="label" htmlFor="word1">Palabra 1</label><input className="input" id="word1" name="word1" defaultValue={initial?.word1} required /></div>
        <div><label className="label" htmlFor="word2">Palabra 2</label><input className="input" id="word2" name="word2" defaultValue={initial?.word2} required /></div>
        <div><label className="label" htmlFor="emotionWord">Emoción</label><input className="input" id="emotionWord" name="emotionWord" defaultValue={initial?.emotionWord} required /></div>
      </div>
      <div><label className="label" htmlFor="content">Texto completo</label><textarea className="input min-h-80 font-serif text-base leading-8" id="content" name="content" defaultValue={initial?.content} required /><FieldError errors={state.fieldErrors?.content} /></div>
      <fieldset><legend className="label">Tiempo de escritura (máximo 05:00)</legend><div className="flex max-w-xs items-center gap-2"><input className="input" aria-label="Minutos" name="writingMinutes" type="number" min="0" max="5" defaultValue={minutes} /><span>:</span><input className="input" aria-label="Segundos" name="writingSeconds" type="number" min="0" max="59" defaultValue={seconds} /></div><FieldError errors={state.fieldErrors?.writingMinutes} /></fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="label" htmlFor="source">Origen de las palabras</label><select className="input" id="source" name="source" defaultValue={initial?.source ?? ""}><option value="">Sin especificar</option>{Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <PromptProviderPicker readers={readers} initialId={initial?.promptProviderUserId} errors={state.fieldErrors?.promptProviderUserId} />
      </div>
      <div><label className="label" htmlFor="notes">Notas privadas</label><textarea className="input min-h-28" id="notes" name="notes" defaultValue={initial?.notes ?? ""} /></div>
      <SubmitButton>{storyCode ? "Guardar nueva revisión" : "Crear historia"}</SubmitButton>
    </form>
  );
}

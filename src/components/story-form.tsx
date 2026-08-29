"use client";

import { StoryPromptType, StorySource } from "@prisma/client";
import { useActionState } from "react";
import { createStoryAction, reviseStoryAction } from "@/app/actions/stories";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";
import { PromptProviderOption, PromptProviderPicker } from "@/components/prompt-provider-picker";
import { initialActionState } from "@/lib/action-state";
import { SOURCE_LABELS } from "@/lib/constants";

type InitialStory = {
  title: string;
  promptType: StoryPromptType;
  word1: string | null;
  word2: string | null;
  place: string | null;
  objectWord: string | null;
  emotionWord: string;
  content: string;
  writingTimeSeconds: number | null;
  source: StorySource | null;
  promptProviderUserId: string | null;
  notes: string | null;
};

type StoryRequestPrefill = {
  id: string;
  place: string;
  objectWord: string;
  emotionWord: string;
  requester: PromptProviderOption;
};

export function StoryForm({ storyCode, initial, readers, request }: { storyCode?: string; initial?: InitialStory; readers: PromptProviderOption[]; request?: StoryRequestPrefill | null }) {
  const serverAction = storyCode ? reviseStoryAction.bind(null, storyCode) : createStoryAction;
  const [state, action] = useActionState(serverAction, initialActionState);
  const promptType = initial?.promptType ?? StoryPromptType.PLACE_OBJECT_EMOTION;
  const minutes = initial?.writingTimeSeconds == null ? 5 : Math.floor(initial.writingTimeSeconds / 60);
  const seconds = initial?.writingTimeSeconds == null ? 0 : initial.writingTimeSeconds % 60;

  return (
    <form action={action} className="card space-y-6 p-6">
      <input type="hidden" name="promptType" value={promptType} />
      {request && <input type="hidden" name="storyRequestId" value={request.id} />}
      <FormMessage state={state} />
      {request && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-bold">Historia solicitada por {request.requester.name} (@{request.requester.username})</p><p className="mt-1">El prompt se conserva exactamente como fue enviado por el lector.</p></div>}
      <div>
        <label className="label" htmlFor="title">Título</label>
        <input className="input" id="title" name="title" defaultValue={initial?.title} required />
        <FieldError errors={state.fieldErrors?.title} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {promptType === StoryPromptType.PLACE_OBJECT_EMOTION ? <>
          <div>
            <label className="label" htmlFor="place">Lugar</label>
            <input className="input read-only:bg-stone-100" id="place" name="place" defaultValue={initial?.place ?? request?.place ?? ""} maxLength={120} readOnly={Boolean(request)} required />
            <FieldError errors={state.fieldErrors?.place} />
          </div>
          <div>
            <label className="label" htmlFor="objectWord">Objeto</label>
            <input className="input read-only:bg-stone-100" id="objectWord" name="objectWord" defaultValue={initial?.objectWord ?? request?.objectWord ?? ""} maxLength={80} readOnly={Boolean(request)} required />
            <FieldError errors={state.fieldErrors?.objectWord} />
          </div>
        </> : <>
          <div>
            <label className="label" htmlFor="word1">Palabra 1</label>
            <input className="input" id="word1" name="word1" defaultValue={initial?.word1 ?? ""} maxLength={80} required />
            <FieldError errors={state.fieldErrors?.word1} />
          </div>
          <div>
            <label className="label" htmlFor="word2">Palabra 2</label>
            <input className="input" id="word2" name="word2" defaultValue={initial?.word2 ?? ""} maxLength={80} required />
            <FieldError errors={state.fieldErrors?.word2} />
          </div>
        </>}
        <div>
          <label className="label" htmlFor="emotionWord">Emoción</label>
          <input className="input read-only:bg-stone-100" id="emotionWord" name="emotionWord" defaultValue={initial?.emotionWord ?? request?.emotionWord ?? ""} maxLength={80} readOnly={Boolean(request)} required />
          <FieldError errors={state.fieldErrors?.emotionWord} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="content">Texto completo</label>
        <textarea className="input min-h-80 font-serif text-base leading-8" id="content" name="content" defaultValue={initial?.content} required />
        <FieldError errors={state.fieldErrors?.content} />
      </div>
      <fieldset>
        <legend className="label">Tiempo de escritura (máximo 05:00)</legend>
        <div className="flex max-w-xs items-center gap-2">
          <input className="input" aria-label="Minutos" name="writingMinutes" type="number" min="0" max="5" defaultValue={minutes} />
          <span>:</span>
          <input className="input" aria-label="Segundos" name="writingSeconds" type="number" min="0" max="59" defaultValue={seconds} />
        </div>
        <FieldError errors={state.fieldErrors?.writingMinutes} />
      </fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="source">Origen del prompt</label>
          <select className="input" id="source" name="source" defaultValue={initial?.source ?? (request ? StorySource.FRIENDS : "")}>
            <option value="">Sin especificar</option>
            {Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {request ? <div><label className="label">Persona que proporcionó el prompt</label><input type="hidden" name="promptProviderUserId" value={request.requester.id} /><div className="input bg-stone-100">@{request.requester.username} — {request.requester.name}</div><FieldError errors={state.fieldErrors?.promptProviderUserId} /></div> : <PromptProviderPicker readers={readers} initialId={initial?.promptProviderUserId} errors={state.fieldErrors?.promptProviderUserId} />}
      </div>
      <div>
        <label className="label" htmlFor="notes">Notas privadas</label>
        <textarea className="input min-h-28" id="notes" name="notes" defaultValue={initial?.notes ?? ""} />
      </div>
      <SubmitButton>{storyCode ? "Guardar nueva revisión" : "Crear historia"}</SubmitButton>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { upsertFeedbackAction } from "@/app/actions/feedback";
import { initialActionState } from "@/lib/action-state";
import { FormMessage, SubmitButton } from "@/components/form-controls";

type Existing = {
  overallRating: number;
  clarityRating: number;
  interestRating: number;
  wordIntegrationRating: number;
  emotionClarityRating: number;
  likedMost: string | null;
  improvementSuggestion: string | null;
  additionalFeedback: string | null;
  reactions: { reactionId: string; otherText: string | null }[];
} | null;

const questions = [
  ["overallRating", "¿Qué calificación general le darías a esta historia?", "Muy mala", "Excelente"],
  ["clarityRating", "¿Qué tan fácil fue entender la historia?", "Muy difícil", "Muy fácil"],
  ["interestRating", "¿Qué tan interesante te pareció la historia?", "Nada interesante", "Muy interesante"],
  ["wordIntegrationRating", "¿Qué tan natural sentiste la incorporación de las palabras?", "Muy forzada", "Completamente natural"],
  ["emotionClarityRating", "¿Qué tan claramente percibiste la emoción solicitada?", "No se percibió", "Muy clara"],
] as const;

export function FeedbackForm({ storyCode, reactions, existing }: { storyCode: string; reactions: { id: string; code: string; label: string }[]; existing: Existing }) {
  const [state, action] = useActionState(upsertFeedbackAction.bind(null, storyCode), initialActionState);
  const initiallyOther = reactions.find((reaction) => reaction.code === "OTHER");
  const [otherSelected, setOtherSelected] = useState(Boolean(initiallyOther && existing?.reactions.some((item) => item.reactionId === initiallyOther.id)));
  return (
    <form action={action} className="space-y-8">
      <FormMessage state={state} />
      {questions.map(([name, question, low, high]) => (
        <fieldset key={name} className="card p-5"><legend className="px-1 font-semibold">{question}</legend><div className="mt-4 flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((value) => <label key={value} className="cursor-pointer"><input className="peer sr-only" type="radio" name={name} value={value} defaultChecked={existing?.[name] === value} required /><span className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 bg-white font-bold peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white">{value}</span></label>)}</div><div className="mt-2 flex max-w-xs justify-between text-xs text-stone-500"><span>{low}</span><span>{high}</span></div></fieldset>
      ))}
      <fieldset className="card p-5"><legend className="px-1 font-semibold">¿Qué reacciones te generó la historia?</legend><div className="mt-4 flex flex-wrap gap-2">{reactions.map((reaction) => <label key={reaction.id} className="cursor-pointer"><input className="peer sr-only" type="checkbox" name="reactionIds" value={reaction.id} defaultChecked={existing?.reactions.some((item) => item.reactionId === reaction.id)} onChange={reaction.code === "OTHER" ? (event) => setOtherSelected(event.target.checked) : undefined} /><span className="block rounded-full border border-stone-300 bg-white px-3 py-2 text-sm peer-checked:border-accent peer-checked:bg-red-50 peer-checked:text-red-900">{reaction.label}</span></label>)}</div>{otherSelected && <div className="mt-4"><label className="label" htmlFor="otherText">Describe la otra reacción</label><input className="input" id="otherText" name="otherText" maxLength={200} required defaultValue={existing?.reactions.find((item) => item.reactionId === initiallyOther?.id)?.otherText ?? ""} /></div>}</fieldset>
      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-card">
        <div><label className="label" htmlFor="likedMost">¿Qué fue lo que más te gustó?</label><textarea className="input min-h-28" id="likedMost" name="likedMost" defaultValue={existing?.likedMost ?? ""} /></div>
        <div><label className="label" htmlFor="improvementSuggestion">¿Qué crees que debería mejorar?</label><textarea className="input min-h-28" id="improvementSuggestion" name="improvementSuggestion" defaultValue={existing?.improvementSuggestion ?? ""} /></div>
        <div><label className="label" htmlFor="additionalFeedback">¿Hay algo más que quieras decir?</label><textarea className="input min-h-28" id="additionalFeedback" name="additionalFeedback" defaultValue={existing?.additionalFeedback ?? ""} /></div>
      </div>
      <SubmitButton>{existing ? "Actualizar retroalimentación" : "Enviar retroalimentación"}</SubmitButton>
    </form>
  );
}

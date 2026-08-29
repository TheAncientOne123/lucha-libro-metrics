"use client";

import { useActionState } from "react";
import { upsertCommentAction } from "@/app/actions/comments";
import { FieldError, FormMessage, SubmitButton } from "@/components/form-controls";
import { initialActionState } from "@/lib/action-state";

export function CommentForm({ storyCode, initialContent }: { storyCode: string; initialContent?: string }) {
  const [state, action] = useActionState(upsertCommentAction.bind(null, storyCode), initialActionState);

  return (
    <form action={action} className="mt-6 space-y-4">
      <FormMessage state={state} />
      <div>
        <label className="label" htmlFor="comment-content">Tu comentario</label>
        <textarea
          className="input min-h-44 text-base leading-7"
          defaultValue={initialContent}
          id="comment-content"
          maxLength={3_000}
          minLength={30}
          name="content"
          placeholder="Lo que funcionó fue… Como lector entendí o sentí… Algo que podría fortalecerse es… Me quedó esta pregunta…"
          required
        />
        <div className="mt-1 flex items-start justify-between gap-4">
          <FieldError errors={state.fieldErrors?.content} />
          <span className="ml-auto text-xs text-stone-400">30–3000 caracteres</span>
        </div>
      </div>
      <SubmitButton>{initialContent ? "Actualizar comentario" : "Publicar comentario"}</SubmitButton>
    </form>
  );
}

import { StoryStatus } from "@prisma/client";
import { notFound } from "next/navigation";
import { CommentForm } from "@/components/comment-form";
import { requireReader } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { promptParts, promptProviderSummary } from "@/lib/story-prompts";

export default async function ReaderStoryPage({ params }: { params: Promise<{ storyCode: string }> }) {
  const reader = await requireReader();
  const { storyCode } = await params;
  const story = await db.story.findUnique({
    where: { storyCode, status: StoryStatus.PUBLISHED },
    include: {
      currentRevision: { include: { promptProvider: { select: { name: true, username: true } } } },
      comments: {
        include: {
          user: { select: { id: true, name: true, username: true } },
          storyRevision: { select: { version: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!story?.currentRevision) notFound();
  const revision = story.currentRevision;
  const ownComment = story.comments.find((comment) => comment.userId === reader.id);

  return (
    <div className="pb-20">
      <article className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
          <p className="font-mono text-xs tracking-wider text-stone-400">{story.storyCode} · REVISIÓN {revision.version}</p>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-tight md:text-5xl">{revision.title}</h1>
          <dl className="mt-6 flex flex-wrap gap-2 text-sm">
            {promptParts(revision).map((part, index) => (
              <div className={index === 2 ? "rounded-full bg-red-50 px-3 py-1.5 text-red-900" : "rounded-full bg-stone-100 px-3 py-1.5"} key={part.label}>
                <dt className="inline font-semibold">{part.label}: </dt>
                <dd className="inline">{part.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm font-semibold text-stone-500">{promptProviderSummary(revision)}</p>
          <div className="mt-10 whitespace-pre-wrap font-serif text-lg leading-9 text-stone-800 md:text-xl">{revision.content}</div>
        </div>
      </article>

      <section className="mx-auto max-w-3xl px-5 pt-12">
        <div>
          <p className="text-sm font-semibold text-accent">Lectura compartida</p>
          <h2 className="mt-1 font-serif text-3xl font-bold">Comentarios</h2>
          <p className="mt-2 text-stone-500">Todos los lectores pueden ver los comentarios. Escribe para ayudar a leer con más atención y a mejorar la siguiente historia.</p>
        </div>

        <aside className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <h3 className="font-bold">Antes de publicar</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
            <li><strong>Sé específico:</strong> menciona una escena, frase, decisión narrativa o momento concreto.</li>
            <li><strong>Describe tu lectura:</strong> explica qué entendiste, sentiste o esperabas y qué parte del texto produjo ese efecto.</li>
            <li><strong>Separa observación de sugerencia:</strong> primero señala lo que ocurre en el texto; después propone una posibilidad de mejora.</li>
            <li><strong>Hazlo accionable:</strong> prioriza una o dos ideas útiles en lugar de decir solamente “me gustó” o “no entendí”.</li>
            <li><strong>Cuida el tono:</strong> comenta la historia, no a la persona. También reconoce algo que funciona bien.</li>
          </ol>
          <div className="mt-4 rounded-xl bg-white/70 p-4 text-sm leading-6">
            <p className="font-semibold">Una estructura útil:</p>
            <p>“Lo que funcionó fue… Como lector entendí o sentí… Algo que podría fortalecerse es… Me quedó esta pregunta…”</p>
          </div>
        </aside>

        <CommentForm storyCode={storyCode} initialContent={ownComment?.content} />

        <div className="mt-12 border-t border-stone-200 pt-8">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-xl font-bold">Conversación</h3>
            <span className="muted">{story.comments.length} {story.comments.length === 1 ? "comentario" : "comentarios"}</span>
          </div>
          <div className="mt-5 space-y-4">
            {story.comments.map((comment) => (
              <article className="card p-5" key={comment.id}>
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{comment.user.name}{comment.userId === reader.id && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-800">Tú</span>}</p>
                    <p className="text-xs text-stone-400">@{comment.user.username} · v{comment.storyRevision.version}</p>
                  </div>
                  <p className="text-xs text-stone-400">{formatDate(comment.updatedAt)}{comment.updatedAt.getTime() !== comment.createdAt.getTime() ? " · editado" : ""}</p>
                </header>
                <p className="mt-4 whitespace-pre-wrap leading-7 text-stone-700">{comment.content}</p>
              </article>
            ))}
            {!story.comments.length && <div className="card p-6 text-stone-500">Todavía no hay comentarios. Puedes abrir la conversación con una lectura concreta y respetuosa.</div>}
          </div>
        </div>
      </section>
    </div>
  );
}

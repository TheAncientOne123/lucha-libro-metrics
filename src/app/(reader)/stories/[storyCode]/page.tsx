import { StoryStatus } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeedbackForm } from "@/components/feedback-form";
import { requireReader } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function ReaderStoryPage({ params, searchParams }: { params: Promise<{ storyCode: string }>; searchParams: Promise<{ revision?: string }> }) {
  const reader = await requireReader();
  const { storyCode } = await params;
  const query = await searchParams;
  const [story, reactions] = await Promise.all([
    db.story.findUnique({ where: { storyCode, status: StoryStatus.PUBLISHED }, include: { currentRevision: true, feedback: { where: { userId: reader.id }, include: { storyRevision: true, reactions: true } } } }),
    db.reaction.findMany({ where: { isActive: true }, orderBy: { displayOrder: "asc" } }),
  ]);
  if (!story?.currentRevision) notFound();
  const existing = story.feedback[0] ?? null;
  const hasNewRevision = Boolean(existing && existing.storyRevisionId !== story.currentRevisionId);
  const showingCurrent = hasNewRevision && query.revision === "current";
  const revision = existing && !showingCurrent ? existing.storyRevision : story.currentRevision;
  return <div className="pb-20"><article className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-3xl px-5 py-12 md:py-16"><p className="font-mono text-xs tracking-wider text-stone-400">{story.storyCode} · REVISIÓN {revision.version}</p><h1 className="mt-4 font-serif text-4xl font-bold leading-tight md:text-5xl">{revision.title}</h1><div className="mt-6 flex flex-wrap gap-2 text-sm"><span className="rounded-full bg-stone-100 px-3 py-1.5">{revision.word1}</span><span className="rounded-full bg-stone-100 px-3 py-1.5">{revision.word2}</span><span className="rounded-full bg-red-50 px-3 py-1.5 font-semibold text-red-900">{revision.emotionWord}</span></div>{hasNewRevision && <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{showingCurrent ? <>Estás leyendo la revisión actual. Tu evaluación permanece vinculada a la v{existing?.storyRevision.version}. <Link className="font-bold underline" href={`/stories/${storyCode}`}>Volver a la versión evaluada</Link>.</> : <>Evaluaste la v{existing?.storyRevision.version}; ahora existe la v{story.currentRevision.version}. <Link className="font-bold underline" href={`/stories/${storyCode}?revision=current`}>Leer la revisión actual</Link>.</>}</div>}<div className="mt-10 whitespace-pre-wrap font-serif text-lg leading-9 text-stone-800 md:text-xl">{revision.content}</div></div></article><section className="mx-auto max-w-3xl px-5 pt-12"><h2 className="font-serif text-3xl font-bold">Tu retroalimentación</h2><p className="mt-2 text-stone-500">{existing ? "Puedes modificar tus respuestas cuando quieras." : "Las escalas cuantitativas son obligatorias; los comentarios son opcionales."}</p><div className="mt-8">{showingCurrent ? <div className="card p-6 text-stone-600">Para mantener la integridad de los datos, tu evaluación se edita desde la revisión que calificaste.</div> : <FeedbackForm storyCode={storyCode} reactions={reactions} existing={existing} />}</div></section></div>;
}

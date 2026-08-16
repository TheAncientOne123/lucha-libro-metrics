import { StoryStatus } from "@prisma/client";
import Link from "next/link";
import { requireReader } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

function StoryCard({ story, evaluated }: { story: { storyCode: string; publishedAt: Date | null; currentRevision: { title: string; word1: string; word2: string; emotionWord: string } | null }; evaluated: boolean }) {
  return <article className="card flex h-full flex-col p-6"><div className="flex items-center justify-between gap-3"><span className="font-mono text-xs text-stone-400">{story.storyCode}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${evaluated ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{evaluated ? "Evaluada" : "Pendiente"}</span></div><h3 className="mt-5 font-serif text-2xl font-bold">{story.currentRevision?.title}</h3><p className="mt-2 text-sm text-stone-500">{formatDate(story.publishedAt)}</p>{!evaluated && <p className="mt-4 text-sm text-stone-600">{story.currentRevision?.word1} · {story.currentRevision?.word2} · <span className="font-semibold">{story.currentRevision?.emotionWord}</span></p>}<div className="mt-auto pt-6"><Link className={evaluated ? "button-secondary" : "button-primary"} href={`/stories/${story.storyCode}`}>{evaluated ? "Consultar evaluación" : "Leer historia"}</Link></div></article>;
}

export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const reader = await requireReader();
  const { view } = await searchParams;
  const stories = await db.story.findMany({ where: { status: StoryStatus.PUBLISHED }, include: { currentRevision: true, feedback: { where: { userId: reader.id }, select: { id: true } } }, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }] });
  const pending = stories.filter((story) => !story.feedback.length);
  const evaluated = stories.filter((story) => story.feedback.length);
  return <div className="mx-auto max-w-6xl space-y-10 px-5 py-10"><div><p className="text-sm font-semibold text-accent">Biblioteca privada</p><h1 className="mt-2 font-serif text-4xl font-bold">Hola, {reader.name}</h1><p className="mt-3 text-stone-500">Lee con calma. Tus respuestas pueden editarse después.</p></div>{view !== "evaluated" && <section><div className="mb-5 flex items-baseline justify-between"><h2 className="text-2xl font-bold">Pendientes de evaluar</h2><span className="muted">{pending.length}</span></div><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{pending.map((story) => <StoryCard key={story.id} story={story} evaluated={false} />)}{!pending.length && <p className="card p-6 text-stone-500">No tienes historias pendientes.</p>}</div></section>}{view !== "pending" && <section><div className="mb-5 flex items-baseline justify-between"><h2 className="text-2xl font-bold">Ya evaluadas</h2><span className="muted">{evaluated.length}</span></div><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{evaluated.map((story) => <StoryCard key={story.id} story={story} evaluated />)}{!evaluated.length && <p className="card p-6 text-stone-500">Todavía no has evaluado historias.</p>}</div></section>}</div>;
}

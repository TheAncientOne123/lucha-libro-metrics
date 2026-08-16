import { UserRole } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MetricCard } from "@/components/metric-card";
import { RatingChart } from "@/components/rating-chart";
import { db } from "@/lib/db";
import { formatAverage, formatDate } from "@/lib/format";
import { histogram, pendingReaders, percentage, ratingMetrics } from "@/lib/metrics";

export default async function StoryAnalyticsPage({ params }: { params: Promise<{ storyCode: string }> }) {
  const { storyCode } = await params;
  const [story, activeReaders] = await Promise.all([
    db.story.findUnique({ where: { storyCode }, include: { currentRevision: true, revisions: { orderBy: { version: "desc" } }, feedback: { include: { user: true, storyRevision: true, reactions: { include: { reaction: true } } }, orderBy: { createdAt: "desc" } } } }),
    db.user.findMany({ where: { role: UserRole.READER, isActive: true }, orderBy: { name: "asc" } }),
  ]);
  if (!story?.currentRevision) notFound();
  const metrics = ratingMetrics(story.feedback);
  const pending = pendingReaders(activeReaders, story.feedback.map((item) => item.userId));
  const reactionMap = new Map<string, { label: string; count: number }>();
  for (const feedback of story.feedback) for (const item of feedback.reactions) reactionMap.set(item.reaction.code, { label: item.reaction.label, count: (reactionMap.get(item.reaction.code)?.count ?? 0) + 1 });
  const reactionRows = [...reactionMap.values()].sort((a, b) => b.count - a.count);
  const chartFields = [
    ["Rating", "overallRating"], ["Claridad", "clarityRating"], ["Interés", "interestRating"], ["Integración", "wordIntegrationRating"], ["Emoción", "emotionClarityRating"],
  ] as const;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-between gap-4"><div><p className="font-mono text-sm text-accent">{story.storyCode}</p><h1 className="page-title mt-1">{story.currentRevision.title}</h1><p className="muted mt-2">{story.currentRevision.word1} · {story.currentRevision.word2} · {story.currentRevision.emotionWord}</p></div><Link className="button-secondary self-start" href={`/admin/stories/${story.storyCode}/edit`}>Editar historia</Link></div>
      <details className="card p-6"><summary className="cursor-pointer font-semibold">Leer revisión actual</summary><article className="mx-auto mt-6 max-w-3xl whitespace-pre-wrap font-serif text-lg leading-8">{story.currentRevision.content}</article></details>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"><MetricCard label="Rating" value={formatAverage(metrics.overall)} /><MetricCard label="Claridad" value={formatAverage(metrics.clarity)} /><MetricCard label="Interés" value={formatAverage(metrics.interest)} /><MetricCard label="Integración" value={formatAverage(metrics.integration)} /><MetricCard label="Emoción" value={formatAverage(metrics.emotion)} /></section>
      <section className="grid gap-4 lg:grid-cols-2">{chartFields.map(([title, field]) => <RatingChart key={field} title={title} values={histogram(story.feedback.map((item) => item[field]))} />)}<div className="card p-5"><h3 className="font-semibold">Reacciones frecuentes</h3><div className="mt-4 space-y-3">{reactionRows.map((reaction) => <div key={reaction.label}><div className="flex justify-between text-sm"><span>{reaction.label}</span><span>{reaction.count} · {percentage(reaction.count, metrics.feedbackCount).toFixed(0)}%</span></div><div className="mt-1 h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-moss" style={{ width: `${percentage(reaction.count, metrics.feedbackCount)}%` }} /></div></div>)}{!reactionRows.length && <p className="muted">Sin reacciones todavía.</p>}</div></div></section>
      <section className="grid gap-4 md:grid-cols-2"><div className="card p-5"><h2 className="font-bold">Evaluaron ({story.feedback.length})</h2><ul className="mt-4 space-y-2">{story.feedback.map((item) => <li key={item.id} className="flex justify-between text-sm"><span>{item.user.name}</span><span className="text-stone-500">v{item.storyRevision.version} · {formatDate(item.updatedAt)}</span></li>)}</ul></div><div className="card p-5"><h2 className="font-bold">Pendientes ({pending.length})</h2><ul className="mt-4 space-y-2 text-sm">{pending.map((reader) => <li key={reader.id}>{reader.name}</li>)}{!pending.length && <li className="text-stone-500">Todos respondieron.</li>}</ul></div></section>
      {[["Lo que más gustó", "likedMost"], ["Aspectos a mejorar", "improvementSuggestion"], ["Comentarios adicionales", "additionalFeedback"]] .map(([title, field]) => <section className="card p-6" key={field}><h2 className="text-xl font-bold">{title}</h2><div className="mt-4 space-y-4">{story.feedback.filter((item) => item[field as "likedMost"]).map((item) => <blockquote key={item.id} className="border-l-2 border-accent pl-4"><p className="whitespace-pre-wrap text-stone-700">{item[field as "likedMost"]}</p><footer className="mt-2 text-xs font-semibold text-stone-500">{item.user.name}</footer></blockquote>)}{!story.feedback.some((item) => item[field as "likedMost"]) && <p className="muted">Sin respuestas.</p>}</div></section>)}
      <section className="card p-6"><h2 className="text-xl font-bold">Revisiones</h2><div className="mt-4 overflow-x-auto"><table className="w-full"><thead><tr><th className="table-cell">Versión</th><th className="table-cell">Título</th><th className="table-cell">Fecha</th><th className="table-cell">Evaluaciones vinculadas</th></tr></thead><tbody>{story.revisions.map((revision) => <tr key={revision.id}><td className="table-cell">v{revision.version}</td><td className="table-cell">{revision.title}</td><td className="table-cell">{formatDate(revision.createdAt)}</td><td className="table-cell">{story.feedback.filter((item) => item.storyRevisionId === revision.id).length}</td></tr>)}</tbody></table></div></section>
    </div>
  );
}

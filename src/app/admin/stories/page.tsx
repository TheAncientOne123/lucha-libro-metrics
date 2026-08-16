import { StoryStatus } from "@prisma/client";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { db } from "@/lib/db";
import { ratingMetrics } from "@/lib/metrics";
import { formatAverage, formatDate } from "@/lib/format";

function dateBoundary(value: string | undefined, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function AdminStoriesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; emotion?: string; from?: string; to?: string; minRating?: string; minFeedback?: string; sort?: string; page?: string }> }) {
  const query = await searchParams;
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = 20;
  const stories = await db.story.findMany({
    where: {
      status: Object.values(StoryStatus).includes(query.status as StoryStatus) ? query.status as StoryStatus : undefined,
      createdAt: query.from || query.to ? { gte: dateBoundary(query.from), lte: dateBoundary(query.to, true) } : undefined,
      AND: [
        query.q ? { currentRevision: { is: { OR: [{ title: { contains: query.q, mode: "insensitive" } }, { word1: { contains: query.q, mode: "insensitive" } }, { word2: { contains: query.q, mode: "insensitive" } }, { emotionWord: { contains: query.q, mode: "insensitive" } }] } } } : {},
        query.emotion ? { currentRevision: { is: { emotionWord: { contains: query.emotion, mode: "insensitive" } } } } : {},
      ],
    },
    include: { currentRevision: true, feedback: true },
    orderBy: { createdAt: "desc" },
  });
  const rows = stories.map((story) => ({ story, metrics: ratingMetrics(story.feedback) })).filter(({ metrics }) => (!query.minRating || (metrics.overall ?? 0) >= Number(query.minRating)) && (!query.minFeedback || metrics.feedbackCount >= Number(query.minFeedback)));
  rows.sort((a, b) => query.sort === "rating" ? (b.metrics.overall ?? -1) - (a.metrics.overall ?? -1) : query.sort === "interest" ? (b.metrics.interest ?? -1) - (a.metrics.interest ?? -1) : query.sort === "feedback" ? b.metrics.feedbackCount - a.metrics.feedbackCount : query.sort === "title" ? (a.story.currentRevision?.title ?? "").localeCompare(b.story.currentRevision?.title ?? "", "es") : 0);
  const paginatedRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const pageHref = (target: number) => { const params = new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1]))); params.set("page", String(target)); return `/admin/stories?${params}`; };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">Historias</h1><p className="muted mt-2">Administra publicaciones, revisiones y rendimiento.</p></div><Link className="button-primary" href="/admin/stories/new">Nueva historia</Link></div>
      <form className="card grid gap-3 p-4 md:grid-cols-4 xl:grid-cols-8"><input className="input md:col-span-2" name="q" defaultValue={query.q} placeholder="Buscar título o palabra" /><select className="input" name="status" defaultValue={query.status}><option value="">Todos los estados</option>{Object.values(StoryStatus).map((status) => <option key={status}>{status}</option>)}</select><input className="input" name="emotion" defaultValue={query.emotion} placeholder="Emoción" /><input className="input" aria-label="Fecha desde" name="from" type="date" defaultValue={query.from} /><input className="input" aria-label="Fecha hasta" name="to" type="date" defaultValue={query.to} /><input className="input" name="minRating" type="number" min="1" max="5" step="0.1" defaultValue={query.minRating} placeholder="Rating mínimo" /><input className="input" name="minFeedback" type="number" min="0" defaultValue={query.minFeedback} placeholder="Feedback mínimo" /><select className="input" name="sort" defaultValue={query.sort}><option value="">Más recientes</option><option value="title">Título</option><option value="rating">Mayor rating</option><option value="interest">Mayor interés</option><option value="feedback">Más feedback</option></select><button className="button-secondary xl:col-span-7 xl:justify-self-start">Aplicar filtros</button></form>
      <div className="card overflow-x-auto"><table className="w-full min-w-[920px]"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr>{["ID", "Historia", "Palabra 1", "Palabra 2", "Emoción", "Feedback", "Rating", "Interés", "Estado"].map((header) => <th key={header} className="table-cell">{header}</th>)}</tr></thead><tbody>{paginatedRows.map(({ story, metrics }) => <tr key={story.id} className="hover:bg-stone-50"><td className="table-cell font-mono text-xs">{story.storyCode}</td><td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/stories/${story.storyCode}/analytics`}>{story.currentRevision?.title}</Link><p className="text-xs text-stone-400">{formatDate(story.createdAt)}</p></td><td className="table-cell">{story.currentRevision?.word1}</td><td className="table-cell">{story.currentRevision?.word2}</td><td className="table-cell">{story.currentRevision?.emotionWord}</td><td className="table-cell">{metrics.feedbackCount}</td><td className="table-cell">{formatAverage(metrics.overall)}</td><td className="table-cell">{formatAverage(metrics.interest)}</td><td className="table-cell"><StatusBadge status={story.status} /></td></tr>)}</tbody></table>{!rows.length && <p className="p-6 text-stone-500">No se encontraron historias.</p>}</div>
      {rows.length > pageSize && <nav className="flex items-center justify-between"><Link aria-disabled={page === 1} className={`button-secondary ${page === 1 ? "pointer-events-none opacity-50" : ""}`} href={pageHref(page - 1)}>Anterior</Link><span className="muted">Página {page} de {Math.ceil(rows.length / pageSize)}</span><Link aria-disabled={page * pageSize >= rows.length} className={`button-secondary ${page * pageSize >= rows.length ? "pointer-events-none opacity-50" : ""}`} href={pageHref(page + 1)}>Siguiente</Link></nav>}
    </div>
  );
}

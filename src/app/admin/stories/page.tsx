import { StoryPromptType, StoryStatus } from "@prisma/client";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { promptParts, promptProviderSummary } from "@/lib/story-prompts";

type StoryFilters = {
  q?: string;
  status?: string;
  promptType?: string;
  emotion?: string;
  from?: string;
  to?: string;
  minComments?: string;
  sort?: string;
  page?: string;
};

function dateBoundary(value: string | undefined, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function AdminStoriesPage({ searchParams }: { searchParams: Promise<StoryFilters> }) {
  const query = await searchParams;
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = 20;
  const stories = await db.story.findMany({
    where: {
      status: Object.values(StoryStatus).includes(query.status as StoryStatus) ? query.status as StoryStatus : undefined,
      createdAt: query.from || query.to ? { gte: dateBoundary(query.from), lte: dateBoundary(query.to, true) } : undefined,
      currentRevision: {
        is: {
          promptType: Object.values(StoryPromptType).includes(query.promptType as StoryPromptType) ? query.promptType as StoryPromptType : undefined,
          emotionWord: query.emotion ? { contains: query.emotion, mode: "insensitive" } : undefined,
          OR: query.q ? [
            { title: { contains: query.q, mode: "insensitive" } },
            { word1: { contains: query.q, mode: "insensitive" } },
            { word2: { contains: query.q, mode: "insensitive" } },
            { place: { contains: query.q, mode: "insensitive" } },
            { objectWord: { contains: query.q, mode: "insensitive" } },
            { emotionWord: { contains: query.q, mode: "insensitive" } },
          ] : undefined,
        },
      },
    },
    include: { currentRevision: { include: { promptProvider: { select: { name: true, username: true } } } }, comments: { select: { userId: true } } },
    orderBy: { createdAt: "desc" },
  });

  const minimumComments = Number(query.minComments);
  const rows = stories
    .filter((story) => !query.minComments || story.comments.length >= minimumComments)
    .sort((a, b) => query.sort === "comments"
      ? b.comments.length - a.comments.length
      : query.sort === "title"
        ? (a.currentRevision?.title ?? "").localeCompare(b.currentRevision?.title ?? "", "es")
        : 0);
  const paginatedRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const pageHref = (target: number) => {
    const params = new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])));
    params.set("page", String(target));
    return `/admin/stories?${params}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">Historias</h1><p className="muted mt-2">Administra publicaciones, revisiones y conversaciones.</p></div><Link className="button-primary" href="/admin/stories/new">Nueva historia</Link></div>
      <form className="card grid gap-3 p-4 md:grid-cols-4 xl:grid-cols-8">
        <input className="input md:col-span-2" name="q" defaultValue={query.q} placeholder="Buscar título, lugar, objeto o palabra" />
        <select className="input" name="status" defaultValue={query.status}><option value="">Todos los estados</option>{Object.values(StoryStatus).map((status) => <option key={status}>{status}</option>)}</select>
        <select className="input" name="promptType" defaultValue={query.promptType}><option value="">Todos los prompts</option><option value={StoryPromptType.PLACE_OBJECT_EMOTION}>Lugar + objeto</option><option value={StoryPromptType.LEGACY_WORDS_EMOTION}>Dos palabras (histórico)</option></select>
        <input className="input" name="emotion" defaultValue={query.emotion} placeholder="Emoción" />
        <input className="input" aria-label="Fecha desde" name="from" type="date" defaultValue={query.from} />
        <input className="input" aria-label="Fecha hasta" name="to" type="date" defaultValue={query.to} />
        <input className="input" name="minComments" type="number" min="0" defaultValue={query.minComments} placeholder="Comentarios mínimos" />
        <select className="input" name="sort" defaultValue={query.sort}><option value="">Más recientes</option><option value="title">Título</option><option value="comments">Más comentadas</option></select>
        <button className="button-secondary xl:col-span-7 xl:justify-self-start">Aplicar filtros</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1120px]">
          <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr>{["ID", "Historia", "Usuario", "Tipo de prompt", "Lugar / Palabra 1", "Objeto / Palabra 2", "Emoción", "Comentarios", "Estado"].map((header) => <th key={header} className="table-cell">{header}</th>)}</tr></thead>
          <tbody>{paginatedRows.map((story) => {
            const parts = story.currentRevision ? promptParts(story.currentRevision) : [];
            return <tr key={story.id} className="hover:bg-stone-50">
              <td className="table-cell font-mono text-xs">{story.storyCode}</td>
              <td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/stories/${story.storyCode}/analytics`}>{story.currentRevision?.title}</Link><p className="text-xs text-stone-400">{formatDate(story.createdAt)}</p></td>
              <td className="table-cell text-sm">{story.currentRevision ? promptProviderSummary(story.currentRevision) : "No registrado"}</td>
              <td className="table-cell text-xs">{story.currentRevision?.promptType === StoryPromptType.PLACE_OBJECT_EMOTION ? "Lugar + objeto" : "Dos palabras"}</td>
              <td className="table-cell">{parts[0]?.value}</td>
              <td className="table-cell">{parts[1]?.value}</td>
              <td className="table-cell">{parts[2]?.value}</td>
              <td className="table-cell">{story.comments.length}</td>
              <td className="table-cell"><StatusBadge status={story.status} /></td>
            </tr>;
          })}</tbody>
        </table>
        {!rows.length && <p className="p-6 text-stone-500">No se encontraron historias.</p>}
      </div>
      {rows.length > pageSize && <nav className="flex items-center justify-between"><Link aria-disabled={page === 1} className={`button-secondary ${page === 1 ? "pointer-events-none opacity-50" : ""}`} href={pageHref(page - 1)}>Anterior</Link><span className="muted">Página {page} de {Math.ceil(rows.length / pageSize)}</span><Link aria-disabled={page * pageSize >= rows.length} className={`button-secondary ${page * pageSize >= rows.length ? "pointer-events-none opacity-50" : ""}`} href={pageHref(page + 1)}>Siguiente</Link></nav>}
    </div>
  );
}

import { Prisma, UserRole } from "@prisma/client";
import Link from "next/link";
import { DateColumnFilter, SelectColumnFilter } from "@/components/column-filter";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

type CommentFilters = {
  storyCode?: string;
  userId?: string;
  revision?: string;
  q?: string;
  from?: string;
  to?: string;
};

function positiveInteger(value: string | undefined) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function uuid(value: string | undefined) {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value : undefined;
}

function dateBoundary(value: string | undefined, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function CommentsPage({ searchParams }: { searchParams: Promise<CommentFilters> }) {
  const filters = await searchParams;
  const where: Prisma.StoryCommentWhereInput = {
    story: filters.storyCode ? { storyCode: filters.storyCode } : undefined,
    userId: uuid(filters.userId),
    storyRevision: positiveInteger(filters.revision) ? { version: positiveInteger(filters.revision) } : undefined,
    content: filters.q?.trim() ? { contains: filters.q.trim(), mode: "insensitive" } : undefined,
    updatedAt: filters.from || filters.to ? { gte: dateBoundary(filters.from), lte: dateBoundary(filters.to, true) } : undefined,
  };

  const [comments, readers, stories, revisions] = await Promise.all([
    db.storyComment.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, username: true } },
        story: { select: { storyCode: true } },
        storyRevision: { select: { title: true, version: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.user.findMany({ where: { role: UserRole.READER }, select: { id: true, name: true, username: true }, orderBy: { name: "asc" } }),
    db.story.findMany({ select: { storyCode: true, currentRevision: { select: { title: true } } }, orderBy: { storyCode: "asc" } }),
    db.storyRevision.findMany({ distinct: ["version"], select: { version: true }, orderBy: { version: "asc" } }),
  ]);
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Comentarios</h1><p className="muted mt-2">Comentarios compartidos por los lectores en las historias publicadas.</p></div>
        <div className="flex items-center gap-3"><span className="muted">{comments.length} resultados</span>{hasFilters && <Link className="button-secondary" href="/admin/feedback">Limpiar filtros</Link>}</div>
      </div>
      <form className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-64 flex-1"><label className="label" htmlFor="comment-search">Buscar en comentarios</label><input className="input" defaultValue={filters.q} id="comment-search" name="q" placeholder="Frase o palabra" /></div>
        <button className="button-secondary">Buscar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1050px]">
          <thead className="bg-stone-50 align-top text-xs uppercase tracking-wide text-stone-600">
            <tr>
              <th className="table-cell"><SelectColumnFilter label="Historia" param="storyCode" value={filters.storyCode} allLabel="Todas" options={stories.map((story) => ({ value: story.storyCode, label: `${story.storyCode} — ${story.currentRevision?.title ?? "Sin título"}` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Lector" param="userId" value={filters.userId} allLabel="Todos" options={readers.map((reader) => ({ value: reader.id, label: `${reader.name} (@${reader.username})` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Revisión" param="revision" value={filters.revision} allLabel="Todas" options={revisions.map((item) => ({ value: String(item.version), label: `v${item.version}` }))} /></th>
              <th className="table-cell">Comentario</th>
              <th className="table-cell"><DateColumnFilter from={filters.from} to={filters.to} /></th>
            </tr>
          </thead>
          <tbody>
            {comments.map((item) => (
              <tr key={item.id} className="align-top hover:bg-stone-50">
                <td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/stories/${item.story.storyCode}/analytics`}>{item.storyRevision.title}</Link><p className="text-xs text-stone-400">{item.story.storyCode}</p></td>
                <td className="table-cell"><Link href={`/admin/users/${item.userId}`} className="hover:text-accent">{item.user.name}<span className="block text-xs text-stone-400">@{item.user.username}</span></Link></td>
                <td className="table-cell">v{item.storyRevision.version}</td>
                <td className="table-cell max-w-xl whitespace-pre-wrap leading-6 text-stone-700">{item.content}</td>
                <td className="table-cell whitespace-nowrap">{formatDate(item.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!comments.length && <p className="p-6 text-stone-500">No hay comentarios que coincidan con los filtros.</p>}
      </div>
    </div>
  );
}

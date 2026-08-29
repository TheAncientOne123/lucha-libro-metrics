import { StoryStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { SelectColumnFilter } from "@/components/column-filter";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { percentage } from "@/lib/metrics";

type AnalyticsFilters = {
  userId?: string;
  active?: string;
  commented?: string;
  coverage?: string;
  words?: string;
};

const countOptions = [1, 3, 5, 10, 20].map((value) => ({ value: String(value), label: `≥ ${value}` }));
const coverageOptions = [25, 50, 75, 100].map((value) => ({ value: String(value), label: `≥ ${value}%` }));
const wordOptions = [30, 60, 100, 150, 250].map((value) => ({ value: String(value), label: `≥ ${value}` }));

function minimum(value: string | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function wordCount(content: string) {
  return content.trim().split(/\s+/u).filter(Boolean).length;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<AnalyticsFilters> }) {
  const filters = await searchParams;
  const [readers, published] = await Promise.all([
    db.user.findMany({
      where: { role: UserRole.READER },
      include: { comments: { include: { story: { select: { status: true } } }, orderBy: { updatedAt: "desc" } } },
      orderBy: { name: "asc" },
    }),
    db.story.count({ where: { status: StoryStatus.PUBLISHED } }),
  ]);

  const rows = readers.map((reader) => {
    const publishedComments = reader.comments.filter((comment) => comment.story.status === StoryStatus.PUBLISHED);
    const totalWords = reader.comments.reduce((sum, comment) => sum + wordCount(comment.content), 0);
    const averageWords = reader.comments.length ? totalWords / reader.comments.length : 0;
    return {
      reader,
      commentedStories: reader.comments.length,
      coverage: percentage(publishedComments.length, published),
      averageWords,
      lastCommentAt: reader.comments[0]?.updatedAt ?? null,
    };
  }).filter((row) => {
    if (filters.userId && row.reader.id !== filters.userId) return false;
    if (filters.active === "active" && !row.reader.isActive) return false;
    if (filters.active === "inactive" && row.reader.isActive) return false;
    if (minimum(filters.commented) != null && row.commentedStories < minimum(filters.commented)!) return false;
    if (minimum(filters.coverage) != null && row.coverage < minimum(filters.coverage)!) return false;
    if (minimum(filters.words) != null && row.averageWords < minimum(filters.words)!) return false;
    return true;
  });
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Analytics por lector</h1><p className="muted mt-2">Participación en comentarios; la cobertura considera únicamente historias actualmente publicadas.</p></div>
        <div className="flex items-center gap-3"><span className="muted">{rows.length} lectores</span>{hasFilters && <Link className="button-secondary" href="/admin/analytics">Limpiar filtros</Link>}</div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-stone-50 align-top text-xs uppercase tracking-wide text-stone-600">
            <tr>
              <th className="table-cell"><SelectColumnFilter label="Lector" param="userId" value={filters.userId} allLabel="Todos" options={readers.map((reader) => ({ value: reader.id, label: `${reader.name} (@${reader.username})` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Estado" param="active" value={filters.active} options={[{ value: "active", label: "Activos" }, { value: "inactive", label: "Inactivos" }]} /></th>
              <th className="table-cell"><SelectColumnFilter label="Historias comentadas" param="commented" value={filters.commented} options={countOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Cobertura" param="coverage" value={filters.coverage} options={coverageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Promedio de palabras" param="words" value={filters.words} options={wordOptions} /></th>
              <th className="table-cell">Último comentario</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ reader, commentedStories, coverage, averageWords, lastCommentAt }) => (
              <tr key={reader.id} className="hover:bg-stone-50">
                <td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/users/${reader.id}`}>{reader.name}<span className="block text-xs font-normal text-stone-400">@{reader.username}</span></Link></td>
                <td className="table-cell"><span className={`rounded-full px-2 py-1 text-xs ${reader.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"}`}>{reader.isActive ? "Activo" : "Inactivo"}</span></td>
                <td className="table-cell">{commentedStories}</td>
                <td className="table-cell">{coverage.toFixed(0)}%</td>
                <td className="table-cell">{averageWords.toFixed(0)}</td>
                <td className="table-cell">{formatDate(lastCommentAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-stone-500">No hay lectores que coincidan con los filtros.</p>}
      </div>
    </div>
  );
}

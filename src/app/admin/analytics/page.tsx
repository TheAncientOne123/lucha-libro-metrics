import { StoryStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { SelectColumnFilter } from "@/components/column-filter";
import { db } from "@/lib/db";
import { formatAverage } from "@/lib/format";
import { percentage, ratingMetrics } from "@/lib/metrics";

type AnalyticsFilters = {
  userId?: string;
  active?: string;
  evaluated?: string;
  coverage?: string;
  overall?: string;
  clarity?: string;
  interest?: string;
  integration?: string;
  emotion?: string;
  reaction?: string;
};

const averageOptions = [1, 2, 3, 4, 4.5, 5].map((value) => ({ value: String(value), label: `≥ ${value.toFixed(1)}` }));
const evaluatedOptions = [1, 3, 5, 10, 20].map((value) => ({ value: String(value), label: `≥ ${value}` }));
const coverageOptions = [25, 50, 75, 100].map((value) => ({ value: String(value), label: `≥ ${value}%` }));

function minimum(value: string | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<AnalyticsFilters> }) {
  const filters = await searchParams;
  const [readers, published, reactions] = await Promise.all([
    db.user.findMany({ where: { role: UserRole.READER }, include: { feedback: { include: { reactions: { include: { reaction: true } } } } }, orderBy: { name: "asc" } }),
    db.story.count({ where: { status: StoryStatus.PUBLISHED } }),
    db.reaction.findMany({ select: { code: true, label: true }, orderBy: { displayOrder: "asc" } }),
  ]);
  const publishedFeedback = await db.storyFeedback.groupBy({ by: ["userId"], where: { story: { status: StoryStatus.PUBLISHED } }, _count: true });
  const coverageByUser = new Map(publishedFeedback.map((row) => [row.userId, row._count]));
  const rows = readers.map((reader) => {
    const metrics = ratingMetrics(reader.feedback);
    const reactionCounts = new Map<string, { code: string; label: string; count: number }>();
    for (const item of reader.feedback.flatMap((feedback) => feedback.reactions)) {
      const previous = reactionCounts.get(item.reaction.code);
      reactionCounts.set(item.reaction.code, { code: item.reaction.code, label: item.reaction.label, count: (previous?.count ?? 0) + 1 });
    }
    const topReaction = [...reactionCounts.values()].sort((a, b) => b.count - a.count)[0];
    return { reader, metrics, coverage: percentage(coverageByUser.get(reader.id) ?? 0, published), reactionCodes: new Set(reactionCounts.keys()), topReaction };
  }).filter((row) => {
    if (filters.userId && row.reader.id !== filters.userId) return false;
    if (filters.active === "active" && !row.reader.isActive) return false;
    if (filters.active === "inactive" && row.reader.isActive) return false;
    if (minimum(filters.evaluated) != null && row.metrics.feedbackCount < minimum(filters.evaluated)!) return false;
    if (minimum(filters.coverage) != null && row.coverage < minimum(filters.coverage)!) return false;
    if (minimum(filters.overall) != null && (row.metrics.overall == null || row.metrics.overall < minimum(filters.overall)!)) return false;
    if (minimum(filters.clarity) != null && (row.metrics.clarity == null || row.metrics.clarity < minimum(filters.clarity)!)) return false;
    if (minimum(filters.interest) != null && (row.metrics.interest == null || row.metrics.interest < minimum(filters.interest)!)) return false;
    if (minimum(filters.integration) != null && (row.metrics.integration == null || row.metrics.integration < minimum(filters.integration)!)) return false;
    if (minimum(filters.emotion) != null && (row.metrics.emotion == null || row.metrics.emotion < minimum(filters.emotion)!)) return false;
    if (filters.reaction && !row.reactionCodes.has(filters.reaction)) return false;
    return true;
  });

  const hasFilters = Object.values(filters).some(Boolean);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Analytics por lector</h1><p className="muted mt-2">Los filtros de métricas usan mínimos; la reacción incluye lectores que la eligieron al menos una vez.</p></div>
        <div className="flex items-center gap-3"><span className="muted">{rows.length} lectores</span>{hasFilters && <Link className="button-secondary" href="/admin/analytics">Limpiar filtros</Link>}</div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1220px]">
          <thead className="bg-stone-50 align-top text-xs uppercase tracking-wide text-stone-600">
            <tr>
              <th className="table-cell"><SelectColumnFilter label="Lector" param="userId" value={filters.userId} allLabel="Todos" options={readers.map((reader) => ({ value: reader.id, label: `${reader.name} (@${reader.username})` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Estado" param="active" value={filters.active} options={[{ value: "active", label: "Activos" }, { value: "inactive", label: "Inactivos" }]} /></th>
              <th className="table-cell"><SelectColumnFilter label="Evaluadas" param="evaluated" value={filters.evaluated} options={evaluatedOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Cobertura" param="coverage" value={filters.coverage} options={coverageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Rating" param="overall" value={filters.overall} options={averageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Claridad" param="clarity" value={filters.clarity} options={averageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Interés" param="interest" value={filters.interest} options={averageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Integración" param="integration" value={filters.integration} options={averageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Emoción" param="emotion" value={filters.emotion} options={averageOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Reacción frecuente" param="reaction" value={filters.reaction} allLabel="Todas" options={reactions.map((reaction) => ({ value: reaction.code, label: reaction.label }))} /></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ reader, metrics, coverage, topReaction }) => (
              <tr key={reader.id} className="hover:bg-stone-50">
                <td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/users/${reader.id}`}>{reader.name}<span className="block text-xs font-normal text-stone-400">@{reader.username}</span></Link></td>
                <td className="table-cell"><span className={`rounded-full px-2 py-1 text-xs ${reader.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"}`}>{reader.isActive ? "Activo" : "Inactivo"}</span></td>
                <td className="table-cell">{metrics.feedbackCount}</td>
                <td className="table-cell">{coverage.toFixed(0)}%</td>
                <td className="table-cell">{formatAverage(metrics.overall)}</td>
                <td className="table-cell">{formatAverage(metrics.clarity)}</td>
                <td className="table-cell">{formatAverage(metrics.interest)}</td>
                <td className="table-cell">{formatAverage(metrics.integration)}</td>
                <td className="table-cell">{formatAverage(metrics.emotion)}</td>
                <td className="table-cell">{topReaction ? `${topReaction.label} (${topReaction.count})` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-stone-500">No hay lectores que coincidan con los filtros.</p>}
      </div>
    </div>
  );
}

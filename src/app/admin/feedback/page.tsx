import { Prisma, UserRole } from "@prisma/client";
import Link from "next/link";
import { DateColumnFilter, SelectColumnFilter } from "@/components/column-filter";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

type FeedbackFilters = {
  storyCode?: string;
  userId?: string;
  revision?: string;
  overall?: string;
  clarity?: string;
  interest?: string;
  integration?: string;
  emotion?: string;
  reaction?: string;
  from?: string;
  to?: string;
};

const ratingOptions = [1, 2, 3, 4, 5].map((rating) => ({ value: String(rating), label: `${rating} / 5` }));

function rating(value: string | undefined) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : undefined;
}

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

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<FeedbackFilters> }) {
  const filters = await searchParams;
  const where: Prisma.StoryFeedbackWhereInput = {
    story: filters.storyCode ? { storyCode: filters.storyCode } : undefined,
    userId: uuid(filters.userId),
    storyRevision: positiveInteger(filters.revision) ? { version: positiveInteger(filters.revision) } : undefined,
    overallRating: rating(filters.overall),
    clarityRating: rating(filters.clarity),
    interestRating: rating(filters.interest),
    wordIntegrationRating: rating(filters.integration),
    emotionClarityRating: rating(filters.emotion),
    reactions: filters.reaction ? { some: { reaction: { code: filters.reaction } } } : undefined,
    updatedAt: filters.from || filters.to ? { gte: dateBoundary(filters.from), lte: dateBoundary(filters.to, true) } : undefined,
  };

  const [feedback, readers, stories, reactions, revisions] = await Promise.all([
    db.storyFeedback.findMany({ where, include: { user: true, story: true, storyRevision: true, reactions: { include: { reaction: true } } }, orderBy: { updatedAt: "desc" } }),
    db.user.findMany({ where: { role: UserRole.READER }, select: { id: true, name: true, username: true }, orderBy: { name: "asc" } }),
    db.story.findMany({ select: { storyCode: true, currentRevision: { select: { title: true } } }, orderBy: { storyCode: "asc" } }),
    db.reaction.findMany({ select: { code: true, label: true }, orderBy: { displayOrder: "asc" } }),
    db.storyRevision.findMany({ distinct: ["version"], select: { version: true }, orderBy: { version: "asc" } }),
  ]);

  const hasFilters = Object.values(filters).some(Boolean);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Evaluaciones</h1><p className="muted mt-2">Abre el encabezado de una columna para filtrar sus valores.</p></div>
        <div className="flex items-center gap-3"><span className="muted">{feedback.length} resultados</span>{hasFilters && <Link className="button-secondary" href="/admin/feedback">Limpiar filtros</Link>}</div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1320px]">
          <thead className="bg-stone-50 align-top text-xs uppercase tracking-wide text-stone-600">
            <tr>
              <th className="table-cell"><SelectColumnFilter label="Historia" param="storyCode" value={filters.storyCode} allLabel="Todas" options={stories.map((story) => ({ value: story.storyCode, label: `${story.storyCode} — ${story.currentRevision?.title ?? "Sin título"}` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Lector" param="userId" value={filters.userId} allLabel="Todos" options={readers.map((reader) => ({ value: reader.id, label: `${reader.name} (@${reader.username})` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Revisión" param="revision" value={filters.revision} allLabel="Todas" options={revisions.map((item) => ({ value: String(item.version), label: `v${item.version}` }))} /></th>
              <th className="table-cell"><SelectColumnFilter label="Rating" param="overall" value={filters.overall} options={ratingOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Claridad" param="clarity" value={filters.clarity} options={ratingOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Interés" param="interest" value={filters.interest} options={ratingOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Integración" param="integration" value={filters.integration} options={ratingOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Emoción" param="emotion" value={filters.emotion} options={ratingOptions} /></th>
              <th className="table-cell"><SelectColumnFilter label="Reacciones" param="reaction" value={filters.reaction} allLabel="Todas" options={reactions.map((reaction) => ({ value: reaction.code, label: reaction.label }))} /></th>
              <th className="table-cell"><DateColumnFilter from={filters.from} to={filters.to} /></th>
            </tr>
          </thead>
          <tbody>
            {feedback.map((item) => (
              <tr key={item.id} className="hover:bg-stone-50">
                <td className="table-cell"><Link className="font-semibold hover:text-accent" href={`/admin/stories/${item.story.storyCode}/analytics`}>{item.storyRevision.title}</Link><p className="text-xs text-stone-400">{item.story.storyCode}</p></td>
                <td className="table-cell"><Link href={`/admin/users/${item.userId}`} className="hover:text-accent">{item.user.name}<span className="block text-xs text-stone-400">@{item.user.username}</span></Link></td>
                <td className="table-cell">v{item.storyRevision.version}</td>
                <td className="table-cell">{item.overallRating}/5</td>
                <td className="table-cell">{item.clarityRating}/5</td>
                <td className="table-cell">{item.interestRating}/5</td>
                <td className="table-cell">{item.wordIntegrationRating}/5</td>
                <td className="table-cell">{item.emotionClarityRating}/5</td>
                <td className="table-cell text-xs">{item.reactions.map((reaction) => reaction.reaction.label).join(", ") || "—"}</td>
                <td className="table-cell">{formatDate(item.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!feedback.length && <p className="p-6 text-stone-500">No hay evaluaciones que coincidan con los filtros.</p>}
      </div>
    </div>
  );
}

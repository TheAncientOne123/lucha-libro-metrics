import { UserRole, StoryStatus } from "@prisma/client";
import Link from "next/link";
import { MetricCard } from "@/components/metric-card";
import { db } from "@/lib/db";
import { formatAverage } from "@/lib/format";

export default async function AdminDashboardPage() {
  const [published, total, activeReaders, feedbackCount, aggregate, recent] = await db.$transaction([
    db.story.count({ where: { status: StoryStatus.PUBLISHED } }),
    db.story.count(),
    db.user.count({ where: { role: UserRole.READER, isActive: true } }),
    db.storyFeedback.count(),
    db.storyFeedback.aggregate({ _avg: { overallRating: true, clarityRating: true, interestRating: true, wordIntegrationRating: true, emotionClarityRating: true } }),
    db.storyFeedback.findMany({ take: 6, orderBy: { updatedAt: "desc" }, include: { user: true, story: { include: { currentRevision: true } } } }),
  ]);
  return (
    <div className="space-y-8">
      <div><p className="text-sm font-semibold text-accent">Vista general</p><h1 className="page-title mt-1">Dashboard</h1></div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label="Historias publicadas" value={published} /><MetricCard label="Historias totales" value={total} /><MetricCard label="Evaluaciones recibidas" value={feedbackCount} /><MetricCard label="Usuarios activos" value={activeReaders} />
        <MetricCard label="Calificación global" value={formatAverage(aggregate._avg.overallRating)} /><MetricCard label="Claridad global" value={formatAverage(aggregate._avg.clarityRating)} /><MetricCard label="Interés global" value={formatAverage(aggregate._avg.interestRating)} /><MetricCard label="Integración global" value={formatAverage(aggregate._avg.wordIntegrationRating)} /><MetricCard label="Claridad emocional" value={formatAverage(aggregate._avg.emotionClarityRating)} />
      </section>
      <section className="card overflow-hidden"><div className="flex items-center justify-between p-5"><h2 className="text-lg font-bold">Actividad reciente</h2><Link className="text-sm font-semibold text-accent" href="/admin/feedback">Ver todas</Link></div><div className="divide-y divide-stone-100">{recent.length ? recent.map((item) => <Link href={`/admin/stories/${item.story.storyCode}/analytics`} key={item.id} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-stone-50"><div><p className="font-semibold">{item.story.currentRevision?.title}</p><p className="muted">{item.user.name}</p></div><span className="text-lg font-bold">{item.overallRating}/5</span></Link>) : <p className="p-5 text-stone-500">Todavía no hay evaluaciones.</p>}</div></section>
    </div>
  );
}

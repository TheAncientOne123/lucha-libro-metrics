import { StoryRequestStatus, StoryStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { MetricCard } from "@/components/metric-card";
import { db } from "@/lib/db";

export default async function AdminDashboardPage() {
  const [published, total, activeReaders, commentCount, storiesWithComments, participatingReaders, legacyFeedbackCount, recent, pendingRequests, recentRequests] = await Promise.all([
    db.story.count({ where: { status: StoryStatus.PUBLISHED } }),
    db.story.count(),
    db.user.count({ where: { role: UserRole.READER, isActive: true } }),
    db.storyComment.count(),
    db.storyComment.groupBy({ by: ["storyId"] }),
    db.storyComment.groupBy({ by: ["userId"] }),
    db.storyFeedback.count(),
    db.storyComment.findMany({
      take: 6,
      orderBy: { updatedAt: "desc" },
      include: { user: { select: { name: true, username: true } }, story: { include: { currentRevision: true } } },
    }),
    db.storyRequest.count({ where: { status: StoryRequestStatus.PENDING } }),
    db.storyRequest.findMany({
      where: { status: StoryRequestStatus.PENDING },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { requester: { select: { name: true, username: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div><p className="text-sm font-semibold text-accent">Vista general</p><h1 className="page-title mt-1">Dashboard</h1></div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Historias publicadas" value={published} />
        <MetricCard label="Historias totales" value={total} />
        <MetricCard label="Comentarios" value={commentCount} />
        <MetricCard label="Lectores activos" value={activeReaders} />
        <MetricCard label="Historias con conversación" value={storiesWithComments.length} detail={`de ${total} historias`} />
        <MetricCard label="Lectores participantes" value={participatingReaders.length} detail="con al menos un comentario" />
        <MetricCard label="Promedio por historia" value={total ? (commentCount / total).toFixed(2) : "0.00"} />
        <MetricCard label="Peticiones pendientes" value={pendingRequests} detail="historias solicitadas por lectores" />
        <MetricCard label="Evaluaciones históricas" value={legacyFeedbackCount} detail="conservadas como datos anteriores" />
      </section>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between p-5"><h2 className="text-lg font-bold">Peticiones nuevas</h2><Link className="text-sm font-semibold text-accent" href="/admin/requests">Ver bandeja</Link></div>
        <div className="divide-y divide-stone-100">
          {recentRequests.length ? recentRequests.map((request) => (
            <Link href={`/admin/stories/new?requestId=${request.id}`} key={request.id} className="block px-5 py-4 hover:bg-stone-50">
              <p className="font-semibold">{request.requester.name} <span className="font-normal text-stone-400">@{request.requester.username}</span></p>
              <p className="mt-1 text-sm text-stone-600">Lugar: {request.place} · Objeto: {request.objectWord} · Emoción: {request.emotionWord}</p>
            </Link>
          )) : <p className="p-5 text-stone-500">No hay peticiones pendientes.</p>}
        </div>
      </section>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between p-5"><h2 className="text-lg font-bold">Comentarios recientes</h2><Link className="text-sm font-semibold text-accent" href="/admin/feedback">Ver todos</Link></div>
        <div className="divide-y divide-stone-100">
          {recent.length ? recent.map((item) => (
            <Link href={`/admin/stories/${item.story.storyCode}/analytics`} key={item.id} className="block px-5 py-4 hover:bg-stone-50">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">{item.story.currentRevision?.title}</p>
                <p className="text-xs text-stone-400">{item.user.name} · @{item.user.username}</p>
              </div>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-stone-600">{item.content}</p>
            </Link>
          )) : <p className="p-5 text-stone-500">Todavía no hay comentarios.</p>}
        </div>
      </section>
    </div>
  );
}

import { StoryRequestStatus, StoryStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MetricCard } from "@/components/metric-card";
import { ResetPasswordForm, UserEditForm } from "@/components/user-edit-forms";
import { db } from "@/lib/db";
import { formatAverage, formatDate } from "@/lib/format";
import { percentage, ratingMetrics } from "@/lib/metrics";

function wordCount(content: string) {
  return content.trim().split(/\s+/u).filter(Boolean).length;
}

const requestStatusLabels: Record<StoryRequestStatus, string> = {
  PENDING: "Pendiente",
  FULFILLED: "Historia creada",
  DECLINED: "Descartada",
};

export default async function UserDetailPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const [user, publishedCount] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        isActive: true,
        comments: { include: { story: { include: { currentRevision: true } }, storyRevision: true }, orderBy: { updatedAt: "desc" } },
        storyRequests: { include: { story: { select: { storyCode: true, currentRevision: { select: { title: true } } } } }, orderBy: { createdAt: "desc" } },
        feedback: { include: { reactions: { include: { reaction: true } } } },
      },
    }),
    db.story.count({ where: { status: StoryStatus.PUBLISHED } }),
  ]);
  if (!user || user.role !== UserRole.READER) notFound();

  const publishedComments = user.comments.filter((comment) => comment.story.status === StoryStatus.PUBLISHED);
  const averageWords = user.comments.length ? user.comments.reduce((sum, comment) => sum + wordCount(comment.content), 0) / user.comments.length : 0;
  const historicalMetrics = ratingMetrics(user.feedback);

  return (
    <div className="space-y-7">
      <div><h1 className="page-title">{user.name}</h1><p className="muted mt-2">@{user.username}</p></div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Historias comentadas" value={user.comments.length} />
        <MetricCard label="Historias solicitadas" value={user.storyRequests.length} />
        <MetricCard label="Cobertura publicada" value={`${percentage(publishedComments.length, publishedCount).toFixed(0)}%`} />
        <MetricCard label="Promedio de palabras" value={averageWords.toFixed(0)} detail="por comentario" />
        <MetricCard label="Último comentario" value={formatDate(user.comments[0]?.updatedAt)} />
        <MetricCard label="Evaluaciones históricas" value={historicalMetrics.feedbackCount} />
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-bold">Peticiones de historias</h2>
        <div className="mt-5 space-y-3">
          {user.storyRequests.map((request) => <article className="rounded-xl border border-stone-200 p-4" key={request.id}><div className="flex flex-wrap items-start justify-between gap-3"><p className="text-sm"><strong>Lugar:</strong> {request.place} · <strong>Objeto:</strong> {request.objectWord} · <strong>Emoción:</strong> {request.emotionWord}</p><span className="text-xs font-semibold text-stone-500">{requestStatusLabels[request.status]}</span></div>{request.story && <Link className="mt-3 inline-block text-sm font-semibold text-accent" href={`/admin/stories/${request.story.storyCode}/edit`}>Ver {request.story.currentRevision?.title ?? request.story.storyCode}</Link>}</article>)}
          {!user.storyRequests.length && <p className="muted">Este lector todavía no ha pedido historias.</p>}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-bold">Comentarios</h2>
        <div className="mt-5 space-y-4">
          {user.comments.map((comment) => <article className="rounded-xl border border-stone-200 p-5" key={comment.id}><div className="flex flex-wrap justify-between gap-3"><Link className="font-semibold hover:text-accent" href={`/admin/stories/${comment.story.storyCode}/analytics`}>{comment.story.currentRevision?.title ?? comment.story.storyCode}</Link><span className="text-xs text-stone-400">v{comment.storyRevision.version} · {formatDate(comment.updatedAt)}</span></div><p className="mt-3 whitespace-pre-wrap leading-7 text-stone-700">{comment.content}</p></article>)}
          {!user.comments.length && <p className="muted">Este lector todavía no ha comentado.</p>}
        </div>
      </section>

      {user.feedback.length > 0 && <details className="card p-6"><summary className="cursor-pointer font-bold">Métricas del formulario histórico</summary><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><MetricCard label="Rating promedio" value={formatAverage(historicalMetrics.overall)} /><MetricCard label="Claridad promedio" value={formatAverage(historicalMetrics.clarity)} /><MetricCard label="Interés promedio" value={formatAverage(historicalMetrics.interest)} /><MetricCard label="Integración promedio" value={formatAverage(historicalMetrics.integration)} /><MetricCard label="Emoción promedio" value={formatAverage(historicalMetrics.emotion)} /></div></details>}

      <div className="grid gap-6 lg:grid-cols-2"><UserEditForm user={user} /><ResetPasswordForm userId={user.id} /></div>
    </div>
  );
}

import { StoryStatus, UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import { MetricCard } from "@/components/metric-card";
import { ResetPasswordForm, UserEditForm } from "@/components/user-edit-forms";
import { db } from "@/lib/db";
import { formatAverage } from "@/lib/format";
import { percentage, ratingMetrics } from "@/lib/metrics";

export default async function UserDetailPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const [user, publishedCount] = await Promise.all([db.user.findUnique({ where: { id: userId }, include: { feedback: { include: { reactions: { include: { reaction: true } } } } } }), db.story.count({ where: { status: StoryStatus.PUBLISHED } })]);
  if (!user || user.role !== UserRole.READER) notFound();
  const metrics = ratingMetrics(user.feedback);
  const publishedEvaluated = await db.storyFeedback.count({ where: { userId, story: { status: StoryStatus.PUBLISHED } } });
  const counts = new Map<string, number>(); for (const feedback of user.feedback) for (const item of feedback.reactions) counts.set(item.reaction.label, (counts.get(item.reaction.label) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return <div className="space-y-7"><div><h1 className="page-title">{user.name}</h1><p className="muted mt-2">@{user.username}</p></div><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Historias evaluadas" value={metrics.feedbackCount} /><MetricCard label="Cobertura publicada" value={`${percentage(publishedEvaluated, publishedCount).toFixed(0)}%`} /><MetricCard label="Rating promedio" value={formatAverage(metrics.overall)} /><MetricCard label="Claridad promedio" value={formatAverage(metrics.clarity)} /><MetricCard label="Interés promedio" value={formatAverage(metrics.interest)} /><MetricCard label="Integración promedio" value={formatAverage(metrics.integration)} /><MetricCard label="Emoción promedio" value={formatAverage(metrics.emotion)} /><MetricCard label="Reacción más usada" value={top[0]?.[0] ?? "Sin datos"} detail={top.map(([label, count]) => `${label}: ${count}`).join(" · ")} /></section><div className="grid gap-6 lg:grid-cols-2"><UserEditForm user={user} /><ResetPasswordForm userId={user.id} /></div></div>;
}

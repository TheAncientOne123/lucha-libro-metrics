import { StoryStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { changeStoryStatusAction, deleteStoryAction } from "@/app/actions/stories";
import { StoryForm } from "@/components/story-form";
import { StatusBadge } from "@/components/status-badge";
import { db } from "@/lib/db";

export default async function EditStoryPage({ params }: { params: Promise<{ storyCode: string }> }) {
  const { storyCode } = await params;
  const [story, readers] = await Promise.all([
    db.story.findUnique({ where: { storyCode }, include: { currentRevision: true, _count: { select: { feedback: true, comments: true } } } }),
    db.user.findMany({ where: { role: UserRole.READER }, select: { id: true, name: true, username: true, isActive: true }, orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
  ]);
  if (!story?.currentRevision) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-3"><h1 className="page-title">Editar {story.storyCode}</h1><StatusBadge status={story.status} /></div><p className="muted mt-2">Revisión actual: v{story.currentRevision.version}. Cada guardado conserva una nueva versión.</p></div><Link className="button-secondary" href={`/admin/stories/${story.storyCode}/analytics`}>Ver analytics</Link></div>
      <div className="card flex flex-wrap gap-3 p-4">
        {story.status !== StoryStatus.PUBLISHED && <form action={changeStoryStatusAction.bind(null, story.storyCode, StoryStatus.PUBLISHED)}><button className="button-primary">Publicar</button></form>}
        {story.status === StoryStatus.PUBLISHED && <form action={changeStoryStatusAction.bind(null, story.storyCode, StoryStatus.DRAFT)}><button className="button-secondary">Despublicar</button></form>}
        {story.status !== StoryStatus.ARCHIVED && <form action={changeStoryStatusAction.bind(null, story.storyCode, StoryStatus.ARCHIVED)}><button className="button-secondary">Archivar</button></form>}
        <form action={deleteStoryAction.bind(null, story.storyCode)}><button className="button-danger">{story.publishedAt || story._count.feedback || story._count.comments ? "Archivar de forma segura" : "Eliminar borrador"}</button></form>
      </div>
      {story.status === StoryStatus.ARCHIVED ? <div className="card p-6 text-stone-600">Las historias archivadas conservan sus datos y no se pueden editar.</div> : <StoryForm storyCode={story.storyCode} initial={story.currentRevision} readers={readers} />}
    </div>
  );
}

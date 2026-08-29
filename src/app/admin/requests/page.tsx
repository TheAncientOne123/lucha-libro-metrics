import { StoryRequestStatus } from "@prisma/client";
import Link from "next/link";
import { declineStoryRequestAction, reopenStoryRequestAction } from "@/app/actions/story-requests";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const statusLabels: Record<StoryRequestStatus, string> = {
  PENDING: "Pendiente",
  FULFILLED: "Historia creada",
  DECLINED: "Descartada",
};

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const selectedStatus = Object.values(StoryRequestStatus).includes(status as StoryRequestStatus)
    ? status as StoryRequestStatus
    : undefined;
  const requests = await db.storyRequest.findMany({
    where: { status: selectedStatus },
    include: {
      requester: { select: { id: true, name: true, username: true, isActive: true } },
      story: { select: { storyCode: true, currentRevision: { select: { title: true } } } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-accent">Bandeja del autor</p><h1 className="page-title mt-1">Peticiones de historias</h1><p className="muted mt-2">Cada mensaje contiene el prompt y el lector que lo propuso.</p></div>
        <form className="flex items-end gap-2">
          <div><label className="label" htmlFor="request-status">Estado</label><select className="input" id="request-status" name="status" defaultValue={selectedStatus}><option value="">Todos</option>{Object.values(StoryRequestStatus).map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></div>
          <button className="button-secondary">Filtrar</button>
        </form>
      </div>

      <div className="space-y-4">
        {requests.map((request) => (
          <article className={`card p-6 ${request.status === StoryRequestStatus.PENDING ? "border-amber-300" : ""}`} key={request.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {request.status === StoryRequestStatus.PENDING && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Nueva petición</span>}
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-400">{statusLabels[request.status]}</span>
                </div>
                <p className="mt-3 text-lg"><Link className="font-bold hover:text-accent" href={`/admin/users/${request.requester.id}`}>{request.requester.name}</Link> <span className="text-stone-500">@{request.requester.username}</span> pidió una nueva historia.</p>
                <p className="mt-1 text-xs text-stone-400">{formatDate(request.createdAt)}{!request.requester.isActive ? " · usuario inactivo" : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-stone-100 px-3 py-1.5"><strong>Lugar:</strong> {request.place}</span>
                <span className="rounded-full bg-stone-100 px-3 py-1.5"><strong>Objeto:</strong> {request.objectWord}</span>
                <span className="rounded-full bg-red-50 px-3 py-1.5 text-red-900"><strong>Emoción:</strong> {request.emotionWord}</span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 border-t border-stone-100 pt-4">
              {request.status === StoryRequestStatus.PENDING && <>
                <Link className="button-primary" href={`/admin/stories/new?requestId=${request.id}`}>Escribir esta historia</Link>
                <form action={declineStoryRequestAction.bind(null, request.id)}><button className="button-secondary">Descartar petición</button></form>
              </>}
              {request.status === StoryRequestStatus.DECLINED && <form action={reopenStoryRequestAction.bind(null, request.id)}><button className="button-secondary">Reabrir petición</button></form>}
              {request.story && <Link className="button-secondary" href={`/admin/stories/${request.story.storyCode}/edit`}>Ver {request.story.currentRevision?.title ?? request.story.storyCode}</Link>}
            </div>
          </article>
        ))}
        {!requests.length && <p className="card p-6 text-stone-500">No hay peticiones con este filtro.</p>}
      </div>
    </div>
  );
}

import { StoryRequestStatus } from "@prisma/client";
import Link from "next/link";
import { StoryRequestForm } from "@/components/story-request-form";
import { requireReader } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const statusLabels: Record<StoryRequestStatus, string> = {
  PENDING: "Pendiente",
  FULFILLED: "Historia creada",
  DECLINED: "Descartada",
};

const statusStyles: Record<StoryRequestStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  FULFILLED: "bg-emerald-100 text-emerald-800",
  DECLINED: "bg-stone-200 text-stone-700",
};

export default async function StoryRequestsPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const reader = await requireReader();
  const { sent } = await searchParams;
  const requests = await db.storyRequest.findMany({
    where: { requesterId: reader.id },
    include: { story: { select: { storyCode: true, status: true, currentRevision: { select: { title: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-10">
      <div>
        <p className="text-sm font-semibold text-accent">Tu próximo reto</p>
        <h1 className="mt-2 font-serif text-4xl font-bold">Pedir historia</h1>
        <p className="mt-3 max-w-2xl text-stone-500">Propón un lugar, un objeto y una emoción. La petición llegará al administrador para convertirla en una nueva historia.</p>
      </div>

      {sent === "1" && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Tu petición fue enviada. Podrás consultar aquí cuando la historia esté lista.</p>}
      <StoryRequestForm />

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold">Tus peticiones</h2>
          <span className="muted">{requests.length}</span>
        </div>
        <div className="space-y-4">
          {requests.map((request) => (
            <article className="card p-5" key={request.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap gap-2 text-sm">
                  <span className="rounded-full bg-stone-100 px-3 py-1.5"><strong>Lugar:</strong> {request.place}</span>
                  <span className="rounded-full bg-stone-100 px-3 py-1.5"><strong>Objeto:</strong> {request.objectWord}</span>
                  <span className="rounded-full bg-red-50 px-3 py-1.5 text-red-900"><strong>Emoción:</strong> {request.emotionWord}</span>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[request.status]}`}>{statusLabels[request.status]}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-stone-400">Enviada el {formatDate(request.createdAt)}</p>
                {request.story?.status === "PUBLISHED" && <Link className="button-secondary" href={`/stories/${request.story.storyCode}`}>Leer {request.story.currentRevision?.title ?? request.story.storyCode}</Link>}
                {request.story && request.story.status !== "PUBLISHED" && <p className="text-sm text-stone-500">La historia ya fue creada y todavía no está publicada.</p>}
              </div>
            </article>
          ))}
          {!requests.length && <p className="card p-6 text-stone-500">Todavía no has pedido ninguna historia.</p>}
        </div>
      </section>
    </div>
  );
}

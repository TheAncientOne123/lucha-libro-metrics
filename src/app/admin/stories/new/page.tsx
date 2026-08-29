import { StoryRequestStatus, UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import { z } from "zod";
import { StoryForm } from "@/components/story-form";
import { db } from "@/lib/db";

export default async function NewStoryPage({ searchParams }: { searchParams: Promise<{ requestId?: string }> }) {
  const { requestId } = await searchParams;
  const validRequestId = requestId ? z.string().uuid().safeParse(requestId) : null;
  if (requestId && !validRequestId?.success) notFound();

  const [readers, request] = await Promise.all([
    db.user.findMany({
      where: { role: UserRole.READER },
      select: { id: true, name: true, username: true, isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    validRequestId?.success
      ? db.storyRequest.findFirst({
        where: { id: validRequestId.data, status: StoryRequestStatus.PENDING },
        include: { requester: { select: { id: true, name: true, username: true, isActive: true } } },
      })
      : null,
  ]);

  if (requestId && !request) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Nueva historia</h1>
        <p className="muted mt-2">El prompt usa Lugar + Objeto + Emoción. El código estable se asignará automáticamente.</p>
      </div>
      <StoryForm readers={readers} request={request} />
    </div>
  );
}

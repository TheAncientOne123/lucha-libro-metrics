import "server-only";

import { StoryRequestStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { StoryRequestInput } from "@/lib/validators";

export async function createStoryRequest(requesterId: string, input: StoryRequestInput) {
  const requester = await db.user.findFirst({
    where: { id: requesterId, role: UserRole.READER, isActive: true },
    select: { id: true },
  });
  if (!requester) throw new Error("Tu cuenta no puede enviar peticiones.");

  return db.storyRequest.create({
    data: { requesterId, ...input },
    select: { id: true },
  });
}

export async function declineStoryRequest(requestId: string) {
  const request = await db.storyRequest.findUnique({
    where: { id: requestId },
    select: { status: true },
  });
  if (!request) throw new Error("La petición no existe.");
  if (request.status !== StoryRequestStatus.PENDING) {
    throw new Error("Solamente se pueden descartar peticiones pendientes.");
  }

  await db.storyRequest.update({
    where: { id: requestId },
    data: { status: StoryRequestStatus.DECLINED, resolvedAt: new Date() },
  });
}

export async function reopenStoryRequest(requestId: string) {
  const request = await db.storyRequest.findUnique({
    where: { id: requestId },
    select: { status: true },
  });
  if (!request) throw new Error("La petición no existe.");
  if (request.status !== StoryRequestStatus.DECLINED) {
    throw new Error("Solamente se pueden reabrir peticiones descartadas.");
  }

  await db.storyRequest.update({
    where: { id: requestId },
    data: { status: StoryRequestStatus.PENDING, resolvedAt: null },
  });
}

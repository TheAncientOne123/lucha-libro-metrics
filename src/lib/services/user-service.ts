import "server-only";

import { UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function createReader(input: { name: string; username: string; password: string; isActive: boolean }) {
  const { password, ...userData } = input;
  return db.user.create({
    data: { ...userData, passwordHash: await hashPassword(password), role: UserRole.READER },
  });
}

export async function updateReader(
  id: string,
  input: { name: string; username: string; isActive: boolean },
) {
  return db.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id, role: UserRole.READER },
      data: {
        ...input,
        deactivatedAt: input.isActive ? null : new Date(),
      },
    });
    if (!input.isActive) await tx.session.deleteMany({ where: { userId: id } });
    return user;
  });
}

export async function resetReaderPassword(id: string, password: string) {
  return db.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id, role: UserRole.READER },
      data: { passwordHash: await hashPassword(password) },
    });
    await tx.session.deleteMany({ where: { userId: id } });
    return user;
  });
}

export async function changeOwnPassword(id: string, currentPassword: string, nextPassword: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id } });
  if (!(await verifyPassword(user.passwordHash, currentPassword))) return false;
  await db.$transaction([
    db.user.update({ where: { id }, data: { passwordHash: await hashPassword(nextPassword) } }),
    db.session.deleteMany({ where: { userId: id } }),
  ]);
  return true;
}

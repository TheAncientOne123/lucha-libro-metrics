import "server-only";

import { UserColor, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { USER_COLOR_VALUES } from "@/lib/user-colors";

export async function createReader(input: { name: string; username: string; password: string; isActive: boolean }) {
  const { password, ...userData } = input;
  const passwordHash = await hashPassword(password);
  return db.$transaction(async (tx) => {
    const readers = await tx.user.findMany({
      where: { role: UserRole.READER },
      select: { profileColor: true },
    });
    const usage = new Map<UserColor, number>(USER_COLOR_VALUES.map((color) => [color, 0]));
    for (const reader of readers) usage.set(reader.profileColor, (usage.get(reader.profileColor) ?? 0) + 1);
    const profileColor = USER_COLOR_VALUES.reduce((selected, color) =>
      (usage.get(color) ?? 0) < (usage.get(selected) ?? 0) ? color : selected,
    );
    return tx.user.create({
      data: { ...userData, passwordHash, role: UserRole.READER, profileColor },
    });
  });
}

export function updateOwnProfileColor(id: string, profileColor: UserColor) {
  return db.user.update({
    where: { id, role: UserRole.READER, isActive: true },
    data: { profileColor },
    select: { id: true, profileColor: true },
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

import "server-only";

import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function throttleKey(username: string, ip: string) {
  return createHash("sha256").update(`${username}|${ip}`).digest("hex");
}

export async function loginWithPassword(username: string, password: string, ip: string) {
  const keyHash = throttleKey(username, ip);
  const now = new Date();
  const throttle = await db.loginThrottle.findUnique({ where: { keyHash } });
  if (throttle?.blockedUntil && throttle.blockedUntil > now) return false;

  const user = await db.user.findUnique({ where: { username } });
  const valid = user?.isActive ? await verifyPassword(user.passwordHash, password) : false;
  if (!user) await hashPassword(password);

  if (!valid || !user) {
    const windowExpired = !throttle || now.getTime() - throttle.windowStartedAt.getTime() > WINDOW_MS;
    const attempts = windowExpired ? 1 : (throttle?.attempts ?? 0) + 1;
    await db.loginThrottle.upsert({
      where: { keyHash },
      create: {
        keyHash,
        attempts,
        windowStartedAt: now,
        blockedUntil: attempts >= MAX_ATTEMPTS ? new Date(now.getTime() + WINDOW_MS) : null,
      },
      update: {
        attempts,
        windowStartedAt: windowExpired ? now : throttle?.windowStartedAt,
        blockedUntil: attempts >= MAX_ATTEMPTS ? new Date(now.getTime() + WINDOW_MS) : null,
      },
    });
    return false;
  }

  await db.loginThrottle.deleteMany({ where: { keyHash } });
  await createSession(user.id);
  return user;
}

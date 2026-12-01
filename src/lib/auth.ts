import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { SESSION_COOKIE, signSession, verifySession } from "./session";

export async function startSession(userId: string, studioId: string, remember: boolean) {
  const days = remember ? 30 : 1;
  const token = await signSession({ userId, studioId }, days);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: days * 86400 } : {}),
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in staff member and their studio, or a redirect to the sign-in page. */
export const requireUser = cache(async () => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");
  const user = await db.user.findUnique({
    where: { id: session.userId },
    include: { studio: true },
  });
  if (!user || user.studioId !== session.studioId) redirect("/login");
  return user;
});

const RANK: Record<Role, number> = { FRONT_DESK: 0, INSTRUCTOR: 1, ADMIN: 2, OWNER: 3 };

export function atLeast(role: Role, min: Role) {
  return RANK[role] >= RANK[min];
}

/** Like requireUser, but also blocks roles below `min`. */
export async function requireRole(min: Role) {
  const user = await requireUser();
  if (!atLeast(user.role, min)) redirect("/app?denied=1");
  return user;
}

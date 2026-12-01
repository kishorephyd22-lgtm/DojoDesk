"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";

async function load(studioId: string, id: string) {
  const s = await db.student.findFirst({
    where: { id, studioId },
    include: { rank: { include: { program: { include: { ranks: true } } } } },
  });
  if (!s) throw new Error("Student not found");
  const next = s.rank?.program.ranks.find((r) => r.order === s.rank!.order + 1) ?? null;
  return { s, next };
}

export async function markReady(id: string) {
  const user = await requireRole("INSTRUCTOR");
  const { s, next } = await load(user.studioId, id);
  await db.student.update({ where: { id }, data: { readyAt: new Date(), readyById: user.id, readyNote: null } });
  await logActivity(user.studioId, user.name, `Marked ${s.firstName} ${s.lastName} ready to test${next ? ` for ${next.name}` : ""}`);
  revalidatePath("/app/ranks");
}

export async function notYet(id: string, form: FormData) {
  const user = await requireRole("INSTRUCTOR");
  await load(user.studioId, id);
  const note = String(form.get("note") ?? "").trim() || "Not yet";
  await db.student.update({ where: { id }, data: { readyAt: null, readyById: null, readyNote: note } });
  revalidatePath("/app/ranks");
}

export async function clearReady(id: string) {
  const user = await requireRole("INSTRUCTOR");
  await load(user.studioId, id);
  await db.student.update({ where: { id }, data: { readyAt: null, readyById: null, readyNote: null } });
  revalidatePath("/app/ranks");
}

export async function promote(id: string) {
  const user = await requireRole("INSTRUCTOR");
  const { s, next } = await load(user.studioId, id);
  if (!next) return;
  await db.student.update({
    where: { id },
    data: { rankId: next.id, rankSince: new Date(), readyAt: null, readyById: null, readyNote: null },
  });
  await logActivity(user.studioId, user.name, `Promoted ${s.firstName} ${s.lastName} to ${next.name}`);
  revalidatePath("/app/ranks");
}

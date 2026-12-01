"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";

export type FormState = { error?: string; ok?: string } | undefined;

const ROLES = ["ADMIN", "INSTRUCTOR", "FRONT_DESK"] as const;

const AddSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  title: z.string().trim().optional(),
  role: z.enum(ROLES),
  password: z.string().min(8, "Temporary password must be at least 8 characters."),
});

export async function addStaff(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const parsed = AddSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.role === "ADMIN" && user.role !== "OWNER") return { error: "Only the owner can add admins." };
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "Someone already uses that email." };
  await db.user.create({
    data: { studioId: user.studioId, name: d.name, email: d.email, title: d.title || null, role: d.role, passwordHash: await bcrypt.hash(d.password, 10) },
  });
  await logActivity(user.studioId, user.name, `Added ${d.name} to the team`);
  revalidatePath("/app/team");
  return { ok: `${d.name} can now sign in with ${d.email} and the temporary password you set.` };
}

export async function setRole(userId: string, form: FormData) {
  const user = await requireRole("ADMIN");
  const role = String(form.get("role")) as Role;
  if (!ROLES.includes(role as (typeof ROLES)[number])) return;
  const target = await db.user.findFirst({ where: { id: userId, studioId: user.studioId } });
  if (!target || target.role === "OWNER" || target.id === user.id) return;
  if ((role === "ADMIN" || target.role === "ADMIN") && user.role !== "OWNER") return;
  await db.user.update({ where: { id: userId }, data: { role } });
  await logActivity(user.studioId, user.name, `Changed ${target.name}'s role to ${role.replace("_", " ").toLowerCase()}`);
  revalidatePath("/app/team");
}

export async function removeStaff(userId: string) {
  const user = await requireRole("ADMIN");
  const target = await db.user.findFirst({ where: { id: userId, studioId: user.studioId } });
  if (!target || target.role === "OWNER" || target.id === user.id) return;
  if (target.role === "ADMIN" && user.role !== "OWNER") return;
  await db.user.delete({ where: { id: userId } });
  await logActivity(user.studioId, user.name, `Removed ${target.name} from the team`);
  revalidatePath("/app/team");
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type FormState = { error?: string; ok?: boolean } | undefined;

async function ownFamily(studioId: string, id: string) {
  const f = await db.family.findFirst({ where: { id, studioId } });
  if (!f) throw new Error("Family not found");
  return f;
}

export async function renameFamily(id: string, form: FormData) {
  const user = await requireUser();
  await ownFamily(user.studioId, id);
  const name = String(form.get("name") ?? "").trim();
  if (name) await db.family.update({ where: { id }, data: { name } });
  revalidatePath(`/app/families/${id}`);
}

const GuardianSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  email: z.string().trim().email("Enter a valid email.").or(z.literal("")),
  phone: z.string().trim(),
});

export async function addGuardian(familyId: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  await ownFamily(user.studioId, familyId);
  const parsed = GuardianSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const hasPrimary = await db.guardian.count({ where: { familyId, primary: true } });
  await db.guardian.create({
    data: { familyId, name: parsed.data.name, email: parsed.data.email || null, phone: parsed.data.phone || null, primary: !hasPrimary },
  });
  revalidatePath(`/app/families/${familyId}`);
  return { ok: true };
}

export async function removeGuardian(familyId: string, guardianId: string) {
  const user = await requireUser();
  await ownFamily(user.studioId, familyId);
  await db.guardian.deleteMany({ where: { id: guardianId, familyId } });
  revalidatePath(`/app/families/${familyId}`);
}

export async function makePrimary(familyId: string, guardianId: string) {
  const user = await requireUser();
  await ownFamily(user.studioId, familyId);
  await db.$transaction([
    db.guardian.updateMany({ where: { familyId }, data: { primary: false } }),
    db.guardian.updateMany({ where: { id: guardianId, familyId }, data: { primary: true } }),
  ]);
  revalidatePath(`/app/families/${familyId}`);
}

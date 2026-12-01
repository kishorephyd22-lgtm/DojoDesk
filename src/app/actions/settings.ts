"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";

export type FormState = { error?: string; ok?: boolean } | undefined;

const Schema = z.object({
  name: z.string().trim().min(2, "Enter your studio's name."),
  phone: z.string().trim(),
  address: z.string().trim(),
  classHours: z.string().trim(),
  timezone: z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz), "Choose a valid timezone."),
});

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const parsed = Schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  await db.studio.update({
    where: { id: user.studioId },
    data: { name: d.name, phone: d.phone || null, address: d.address || null, classHours: d.classHours || null, timezone: d.timezone },
  });
  await logActivity(user.studioId, user.name, "Updated studio settings");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function addLocation(form: FormData) {
  const user = await requireRole("ADMIN");
  const name = String(form.get("name") ?? "").trim();
  if (name) await db.location.create({ data: { studioId: user.studioId, name } });
  revalidatePath("/app/settings");
}

export async function removeLocation(id: string) {
  const user = await requireRole("ADMIN");
  await db.location.deleteMany({ where: { id, studioId: user.studioId } });
  revalidatePath("/app/settings");
}

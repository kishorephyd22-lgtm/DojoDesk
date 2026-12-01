"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { parseTime } from "@/lib/dates";

export type FormState = { error?: string } | undefined;

const age = z.string().trim().optional().transform((v) => (v ? Number(v) : null)).refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v < 120), "Ages must be whole numbers.");

const ProgramSchema = z.object({
  name: z.string().trim().min(1, "Enter a program name."),
  description: z.string().trim().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour."),
  minAge: age,
  maxAge: age,
});

type RankInput = { id?: string; name: string; color: string; classesRequired: number };

function readRanks(form: FormData): RankInput[] | { error: string } {
  const ids = form.getAll("rankId").map(String);
  const names = form.getAll("rankName").map(String);
  const colors = form.getAll("rankColor").map(String);
  const classes = form.getAll("rankClasses").map(String);
  const ranks: RankInput[] = [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i].trim();
    if (!name) continue;
    const n = Number(classes[i] || 0);
    if (!Number.isInteger(n) || n < 0) return { error: `Classes for ${name} must be a whole number.` };
    if (!/^#[0-9a-fA-F]{6}$/.test(colors[i])) return { error: `Pick a colour for ${name}.` };
    ranks.push({ id: ids[i] || undefined, name, color: colors[i], classesRequired: n });
  }
  return ranks;
}

async function saveRanks(programId: string, ranks: RankInput[]) {
  const existing = await db.rank.findMany({ where: { programId } });
  const keep = new Set(ranks.map((r) => r.id).filter(Boolean));
  await db.$transaction([
    // Students on a removed rank keep their record but lose that rank.
    db.rank.deleteMany({ where: { programId, id: { notIn: [...keep] as string[] } } }),
    ...ranks.map((r, order) =>
      r.id && existing.some((e) => e.id === r.id)
        ? db.rank.update({ where: { id: r.id }, data: { name: r.name, color: r.color, classesRequired: r.classesRequired, order } })
        : db.rank.create({ data: { programId, name: r.name, color: r.color, classesRequired: r.classesRequired, order } }),
    ),
  ]);
}

export async function saveProgram(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const parsed = ProgramSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const ranks = readRanks(form);
  if ("error" in ranks) return ranks;
  const data = { ...parsed.data, description: parsed.data.description || null };

  let programId = id;
  if (id) {
    const p = await db.program.findFirst({ where: { id, studioId: user.studioId } });
    if (!p) return { error: "Program not found." };
    await db.program.update({ where: { id }, data });
  } else {
    programId = (await db.program.create({ data: { ...data, studioId: user.studioId } })).id;
  }
  await saveRanks(programId!, ranks);
  await logActivity(user.studioId, user.name, `${id ? "Updated" : "Created"} program ${data.name}`);
  redirect("/app/programs");
}

export async function deleteProgram(id: string) {
  const user = await requireRole("ADMIN");
  const p = await db.program.findFirst({ where: { id, studioId: user.studioId } });
  if (!p) return;
  await db.program.delete({ where: { id } });
  await logActivity(user.studioId, user.name, `Deleted program ${p.name}`);
  redirect("/app/programs");
}

const ClassSchema = z.object({
  name: z.string().trim().min(1, "Enter a class name."),
  start: z.string(),
  durationMin: z.coerce.number().int().min(5, "Classes must be at least 5 minutes.").max(480),
  capacity: z.coerce.number().int().min(1).max(500),
  instructorId: z.string().optional(),
  locationId: z.string().optional(),
});

export async function saveClass(programId: string, classId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  const program = await db.program.findFirst({ where: { id: programId, studioId: user.studioId } });
  if (!program) return { error: "Program not found." };
  const parsed = ClassSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const startMinutes = parseTime(d.start);
  if (startMinutes === null) return { error: "Enter a start time." };
  const weekdays = form.getAll("weekdays").map(Number).filter((n) => n >= 0 && n <= 6).sort();
  if (!weekdays.length) return { error: "Pick at least one day." };

  const [instructor, location] = await Promise.all([
    d.instructorId ? db.user.findFirst({ where: { id: d.instructorId, studioId: user.studioId } }) : null,
    d.locationId ? db.location.findFirst({ where: { id: d.locationId, studioId: user.studioId } }) : null,
  ]);
  const data = {
    name: d.name, startMinutes, durationMin: d.durationMin, capacity: d.capacity, weekdays,
    instructorId: instructor?.id ?? null, locationId: location?.id ?? null,
  };
  if (classId) {
    const c = await db.classSlot.findFirst({ where: { id: classId, studioId: user.studioId } });
    if (!c) return { error: "Class not found." };
    await db.classSlot.update({ where: { id: classId }, data });
  } else {
    await db.classSlot.create({ data: { ...data, studioId: user.studioId, programId } });
  }
  await logActivity(user.studioId, user.name, `${classId ? "Updated" : "Added"} class ${d.name}`);
  redirect("/app/programs");
}

export async function deleteClass(classId: string) {
  const user = await requireRole("ADMIN");
  const c = await db.classSlot.findFirst({ where: { id: classId, studioId: user.studioId } });
  if (!c) return;
  await db.classSlot.delete({ where: { id: classId } });
  await logActivity(user.studioId, user.name, `Deleted class ${c.name}`);
  revalidatePath("/app/programs");
  redirect("/app/programs");
}

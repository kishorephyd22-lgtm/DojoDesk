"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { newCheckinCode } from "@/lib/codes";

export type FormState = { error?: string } | undefined;

const opt = z.string().trim().optional().transform((v) => (v ? v : null));

const StudentSchema = z.object({
  firstName: z.string().trim().min(1, "Enter a first name."),
  lastName: z.string().trim().min(1, "Enter a last name."),
  birthDate: opt.refine((v) => !v || !Number.isNaN(Date.parse(v)), "Enter a valid birth date."),
  email: opt.refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid email."),
  phone: opt,
  notes: opt,
  status: z.enum(["ACTIVE", "TRIAL", "ON_HOLD", "INACTIVE"]),
  rankId: opt,
  familyMode: z.enum(["existing", "new", "none"]),
  familyId: opt,
  guardianName: opt,
  guardianEmail: opt.refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid parent email."),
  guardianPhone: opt,
});

async function resolveFamily(studioId: string, d: z.infer<typeof StudentSchema>): Promise<string | null | { error: string }> {
  if (d.familyMode === "none") return null;
  if (d.familyMode === "existing") {
    if (!d.familyId) return { error: "Choose a family." };
    const f = await db.family.findFirst({ where: { id: d.familyId, studioId } });
    return f ? f.id : { error: "That family wasn't found." };
  }
  if (!d.guardianName) return { error: "Enter the parent or guardian's name." };
  const family = await db.family.create({
    data: {
      studioId,
      name: `${d.lastName} family`,
      guardians: { create: { name: d.guardianName, email: d.guardianEmail, phone: d.guardianPhone, primary: true } },
    },
  });
  return family.id;
}

async function validPrograms(studioId: string, form: FormData) {
  const ids = form.getAll("programIds").map(String);
  const programs = await db.program.findMany({ where: { id: { in: ids }, studioId }, select: { id: true } });
  return programs.map((p) => p.id);
}

async function validRank(studioId: string, rankId: string | null) {
  if (!rankId) return null;
  const rank = await db.rank.findFirst({ where: { id: rankId, program: { studioId } } });
  return rank?.id ?? null;
}

export async function createStudent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = StudentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const familyId = await resolveFamily(user.studioId, d);
  if (familyId && typeof familyId === "object") return familyId;
  const programIds = await validPrograms(user.studioId, form);
  const rankId = await validRank(user.studioId, d.rankId);

  const student = await db.student.create({
    data: {
      studioId: user.studioId,
      familyId,
      firstName: d.firstName,
      lastName: d.lastName,
      birthDate: d.birthDate ? new Date(d.birthDate) : null,
      email: d.email,
      phone: d.phone,
      notes: d.notes,
      status: d.status,
      rankId,
      rankSince: rankId ? new Date() : null,
      checkinCode: await newCheckinCode(user.studioId),
      enrollments: { create: programIds.map((programId) => ({ programId })) },
    },
  });
  await logActivity(user.studioId, user.name, `Added student ${d.firstName} ${d.lastName}`);
  redirect(`/app/students/${student.id}?created=1`);
}

export async function updateStudent(id: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await db.student.findFirst({ where: { id, studioId: user.studioId } });
  if (!existing) return { error: "Student not found." };
  const parsed = StudentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const familyId = await resolveFamily(user.studioId, d);
  if (familyId && typeof familyId === "object") return familyId;
  const programIds = await validPrograms(user.studioId, form);
  const rankId = await validRank(user.studioId, d.rankId);
  const rankChanged = rankId !== existing.rankId;

  await db.$transaction([
    db.enrollment.deleteMany({ where: { studentId: id } }),
    db.student.update({
      where: { id },
      data: {
        familyId,
        firstName: d.firstName,
        lastName: d.lastName,
        birthDate: d.birthDate ? new Date(d.birthDate) : null,
        email: d.email,
        phone: d.phone,
        notes: d.notes,
        status: d.status,
        rankId,
        ...(rankChanged ? { rankSince: new Date(), readyAt: null, readyById: null, readyNote: null } : {}),
        enrollments: { create: programIds.map((programId) => ({ programId })) },
      },
    }),
  ]);
  await logActivity(user.studioId, user.name, `Updated student ${d.firstName} ${d.lastName}`);
  redirect(`/app/students/${id}?saved=1`);
}

export async function deleteStudent(id: string) {
  const user = await requireRole("ADMIN");
  const s = await db.student.findFirst({ where: { id, studioId: user.studioId } });
  if (!s) return;
  await db.student.delete({ where: { id } });
  await logActivity(user.studioId, user.name, `Deleted student ${s.firstName} ${s.lastName}`);
  redirect("/app/students");
}

export async function newCode(id: string) {
  const user = await requireUser();
  const s = await db.student.findFirst({ where: { id, studioId: user.studioId } });
  if (!s) return;
  await db.student.update({ where: { id }, data: { checkinCode: await newCheckinCode(user.studioId) } });
  revalidatePath(`/app/students/${id}`);
}

"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isValidISODate } from "@/lib/dates";
import { logActivity } from "@/lib/activity";

export async function setAttendance(classId: string, date: string, studentId: string, present: boolean) {
  const user = await requireUser();
  if (!isValidISODate(date)) throw new Error("Bad date");
  const [cls, student] = await Promise.all([
    db.classSlot.findFirst({ where: { id: classId, studioId: user.studioId } }),
    db.student.findFirst({ where: { id: studentId, studioId: user.studioId } }),
  ]);
  if (!cls || !student) throw new Error("Not found");

  if (present) {
    await db.attendance.upsert({
      where: { studentId_classId_date: { studentId, classId, date } },
      create: { studioId: user.studioId, studentId, classId, date, source: "staff" },
      update: {},
    });
  } else {
    await db.attendance.deleteMany({ where: { studentId, classId, date } });
  }
  revalidatePath(`/app/schedule/${classId}`);
}

export async function markAllPresent(classId: string, date: string, studentIds: string[]) {
  const user = await requireUser();
  if (!isValidISODate(date)) throw new Error("Bad date");
  const cls = await db.classSlot.findFirst({ where: { id: classId, studioId: user.studioId } });
  if (!cls) throw new Error("Not found");
  const valid = await db.student.findMany({ where: { id: { in: studentIds }, studioId: user.studioId }, select: { id: true } });
  await db.attendance.createMany({
    data: valid.map((s) => ({ studioId: user.studioId, studentId: s.id, classId, date, source: "staff" })),
    skipDuplicates: true,
  });
  await logActivity(user.studioId, user.name, `Took attendance for ${cls.name} (${date})`);
  revalidatePath(`/app/schedule/${classId}`);
}

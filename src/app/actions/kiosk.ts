"use server";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatTime, minutesNowIn, todayIn, weekdayOf } from "@/lib/dates";

export type KioskResult =
  | { kind: "error"; message: string }
  | { kind: "choose"; code: string; name: string; classes: { id: string; label: string }[] }
  | { kind: "done"; name: string; className: string; total: number; rank?: { name: string; color: string }; already: boolean };

export async function kioskCheckIn(code: string, classId?: string): Promise<KioskResult> {
  const user = await requireUser();
  const { studio } = user;
  if (!/^\d{4}$/.test(code)) return { kind: "error", message: "Codes are 4 digits." };

  const student = await db.student.findUnique({
    where: { studioId_checkinCode: { studioId: studio.id, checkinCode: code } },
    include: { enrollments: true, rank: true },
  });
  if (!student || student.status === "INACTIVE") return { kind: "error", message: "We couldn't find that code. Ask the front desk." };
  if (student.status === "ON_HOLD") return { kind: "error", message: `${student.firstName}'s membership is on hold. Please see the front desk.` };

  const today = todayIn(studio.timezone);
  const programIds = student.enrollments.map((e) => e.programId);
  const classes = await db.classSlot.findMany({
    where: { studioId: studio.id, programId: { in: programIds }, weekdays: { has: weekdayOf(today) } },
    orderBy: { startMinutes: "asc" },
  });
  if (!classes.length) return { kind: "error", message: `No class for ${student.firstName} today. See you next time!` };

  let target = classId ? classes.find((c) => c.id === classId) : undefined;
  if (!target) {
    const now = minutesNowIn(studio.timezone);
    // Classes you could be arriving for: starting within the next 90 minutes, or started up to 45 minutes ago.
    const window = classes.filter((c) => c.startMinutes - now <= 90 && now - c.startMinutes <= 45);
    if (window.length === 1) target = window[0];
    else {
      const options = window.length ? window : classes;
      if (options.length === 1) target = options[0];
      else
        return {
          kind: "choose",
          code,
          name: student.firstName,
          classes: options.map((c) => ({ id: c.id, label: `${formatTime(c.startMinutes)} · ${c.name}` })),
        };
    }
  }

  const { count } = await db.attendance.createMany({
    data: [{ studioId: studio.id, studentId: student.id, classId: target.id, date: today, source: "kiosk" }],
    skipDuplicates: true,
  });
  const already = count === 0;
  const total = await db.attendance.count({ where: { studentId: student.id } });
  return {
    kind: "done",
    name: student.firstName,
    className: `${formatTime(target.startMinutes)} · ${target.name}`,
    total,
    rank: student.rank ? { name: student.rank.name, color: student.rank.color } : undefined,
    already,
  };
}

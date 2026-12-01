import "server-only";
import { db } from "./db";
import { todayIn, weekdayOf } from "./dates";

export async function classesOn(studioId: string, date: string) {
  const wd = weekdayOf(date);
  const classes = await db.classSlot.findMany({
    where: { studioId, weekdays: { has: wd } },
    include: { program: true, instructor: true, location: true },
    orderBy: { startMinutes: "asc" },
  });
  const [checked, enrolled] = await Promise.all([
    db.attendance.groupBy({ by: ["classId"], where: { studioId, date }, _count: true }),
    db.enrollment.groupBy({
      by: ["programId"],
      where: { student: { studioId, status: { in: ["ACTIVE", "TRIAL"] } } },
      _count: true,
    }),
  ]);
  return classes.map((c) => ({
    ...c,
    checkedIn: checked.find((x) => x.classId === c.id)?._count ?? 0,
    enrolled: enrolled.find((x) => x.programId === c.programId)?._count ?? 0,
  }));
}

/** Most recent class date per student. */
export async function lastSeenMap(studioId: string) {
  const rows = await db.attendance.groupBy({ by: ["studentId"], where: { studioId }, _max: { date: true } });
  return new Map(rows.map((r) => [r.studentId, r._max.date!]));
}

/**
 * Students progressing through ranks: classes attended since their current rank, the next rank,
 * and whether an instructor has signed them off as ready to test.
 */
export async function rankProgress(studioId: string, timezone: string, programId?: string) {
  const students = await db.student.findMany({
    where: {
      studioId,
      status: { in: ["ACTIVE", "TRIAL"] },
      rankId: { not: null },
      ...(programId ? { rank: { programId } } : {}),
    },
    include: { rank: { include: { program: { include: { ranks: { orderBy: { order: "asc" } } } } } }, readyBy: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });

  const counts = await Promise.all(
    students.map((s) =>
      db.attendance.count({
        where: { studentId: s.id, ...(s.rankSince ? { date: { gte: todayIn(timezone, s.rankSince) } } : {}) },
      }),
    ),
  );

  return students
    .map((s, i) => {
      const ranks = s.rank!.program.ranks;
      const next = ranks.find((r) => r.order === s.rank!.order + 1) ?? null;
      return {
        student: s,
        current: s.rank!,
        next,
        classes: counts[i],
        required: next?.classesRequired ?? 0,
        eligible: !!next && counts[i] >= next.classesRequired,
      };
    })
    .filter((p) => p.next);
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatTime, isValidISODate, todayIn, weekdayOf } from "@/lib/dates";
import { Empty, PageHeader } from "@/components/ui";
import { AttendanceList } from "./AttendanceList";

export const metadata = { title: "Attendance" };

export default async function ClassAttendance({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { studio } = await requireUser();
  const { classId } = await params;
  const sp = await searchParams;
  const date = isValidISODate(sp.date) ? sp.date : todayIn(studio.timezone);

  const cls = await db.classSlot.findFirst({
    where: { id: classId, studioId: studio.id },
    include: { program: true, instructor: true, location: true },
  });
  if (!cls) notFound();

  const [students, attendance] = await Promise.all([
    db.student.findMany({
      where: { studioId: studio.id, status: { in: ["ACTIVE", "TRIAL"] }, enrollments: { some: { programId: cls.programId } } },
      include: { rank: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    db.attendance.findMany({ where: { classId, date } }),
  ]);
  const byStudent = new Map(attendance.map((a) => [a.studentId, a]));
  // Include anyone checked in who isn't (or is no longer) enrolled in the program.
  const extraIds = attendance.map((a) => a.studentId).filter((id) => !students.some((s) => s.id === id));
  const extras = extraIds.length ? await db.student.findMany({ where: { id: { in: extraIds } }, include: { rank: true } }) : [];

  const rows = [...students, ...extras].map((s) => ({
    id: s.id,
    name: `${s.firstName} ${s.lastName}`,
    rank: s.rank ? { name: s.rank.name, color: s.rank.color } : null,
    trial: s.status === "TRIAL",
    present: byStudent.has(s.id),
    kiosk: byStudent.get(s.id)?.source === "kiosk",
  }));

  const scheduled = cls.weekdays.includes(weekdayOf(date));

  return (
    <>
      <Link href={`/app/schedule?week=${date}`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ChevronLeft size={16} /> Schedule
      </Link>
      <PageHeader
        title={`${formatTime(cls.startMinutes)} · ${cls.name}`}
        subtitle={[formatDate(date), cls.program.name, cls.instructor?.name, cls.location?.name].filter(Boolean).join(" · ")}
      />
      {!scheduled && <p className="alert-error mb-4">This class doesn&apos;t normally meet on {formatDate(date, { weekday: "long" })}.</p>}
      {rows.length ? (
        <AttendanceList classId={cls.id} date={date} rows={rows} />
      ) : (
        <section className="card">
          <Empty title={`No students in ${cls.program.name} yet`}>
            <Link className="link" href="/app/students/new">Add a student</Link> and enroll them in this program.
          </Empty>
        </section>
      )}
    </>
  );
}

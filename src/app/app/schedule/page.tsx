import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, formatDate, formatTime, isValidISODate, startOfWeek, todayIn, weekdayOf, WEEKDAYS } from "@/lib/dates";
import { FilterChips, PageHeader } from "@/components/ui";

export const metadata = { title: "Schedule" };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ week?: string; program?: string }> }) {
  const { studio } = await requireUser();
  const sp = await searchParams;
  const today = todayIn(studio.timezone);
  const weekStart = startOfWeek(isValidISODate(sp.week) ? sp.week : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const program = sp.program ?? "all";

  const [programs, classes, attendance] = await Promise.all([
    db.program.findMany({ where: { studioId: studio.id }, orderBy: { name: "asc" } }),
    db.classSlot.findMany({
      where: { studioId: studio.id, ...(program !== "all" ? { programId: program } : {}) },
      include: { program: true, instructor: true, location: true },
      orderBy: { startMinutes: "asc" },
    }),
    db.attendance.groupBy({ by: ["classId", "date"], where: { studioId: studio.id, date: { gte: days[0], lte: days[6] } }, _count: true }),
  ]);
  const count = (classId: string, date: string) => attendance.find((a) => a.classId === classId && a.date === date)?._count ?? 0;
  const q = (week: string, prog = program) => `/app/schedule?week=${week}${prog !== "all" ? `&program=${prog}` : ""}`;

  return (
    <>
      <PageHeader
        title="Schedule"
        subtitle={`Week of ${formatDate(days[0], { month: "long", day: "numeric" })} – ${formatDate(days[6], { month: "long", day: "numeric", year: "numeric" })}. Click a class to take attendance.`}
        actions={<Link href="/app/programs" className="btn-primary"><Plus size={16} /> New class</Link>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Link href={q(addDays(weekStart, -7))} className="btn btn-sm" aria-label="Previous week"><ChevronLeft size={16} /></Link>
          <Link href={q(today)} className="btn btn-sm">This week</Link>
          <Link href={q(addDays(weekStart, 7))} className="btn btn-sm" aria-label="Next week"><ChevronRight size={16} /></Link>
        </div>
        <FilterChips
          current={program}
          options={[{ value: "all", label: "All programs" }, ...programs.map((p) => ({ value: p.id, label: p.name }))]}
          build={(v) => q(weekStart, v)}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d) => {
          const dayClasses = classes.filter((c) => c.weekdays.includes(weekdayOf(d)));
          const isToday = d === today;
          const past = d < today;
          return (
            <div key={d} className={`card min-h-32 p-3 ${isToday ? "ring-2 ring-brand" : ""}`}>
              <p className="mb-2 flex items-baseline gap-2">
                <span className={`text-lg font-bold ${isToday ? "text-brand" : ""}`}>{Number(d.slice(8))}</span>
                <span className="text-sm text-muted">{WEEKDAYS[weekdayOf(d)]}</span>
              </p>
              <div className="space-y-2">
                {dayClasses.map((c) => (
                  <Link
                    key={c.id}
                    href={`/app/schedule/${c.id}?date=${d}`}
                    className="block rounded-lg border-l-4 bg-slate-50 px-2.5 py-2 text-xs transition hover:bg-slate-100"
                    style={{ borderColor: c.program.color }}
                  >
                    <p className="font-semibold text-ink">{formatTime(c.startMinutes).replace(" ", " ")} {c.name}</p>
                    <p className="text-muted">{[c.instructor?.name.split(" ")[0], c.location?.name].filter(Boolean).join(" · ")}</p>
                    {(past || isToday) && <p className="mt-0.5 text-muted">{count(c.id, d)} attended</p>}
                  </Link>
                ))}
                {!dayClasses.length && <p className="text-xs text-muted">No classes</p>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

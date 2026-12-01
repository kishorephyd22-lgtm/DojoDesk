import Link from "next/link";
import { ScanLine, UserPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, daysBetween, formatDate, hourIn, relativeTime, todayIn } from "@/lib/dates";
import { classesOn, lastSeenMap, rankProgress } from "@/lib/queries";
import { Avatar, Empty, PageHeader, Pill, Stat } from "@/components/ui";
import { ClassRow } from "@/components/ClassRow";

export const metadata = { title: "Home" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const { studio } = user;
  const today = todayIn(studio.timezone);
  const start28 = addDays(today, -27);

  const [active, joined30, checkins, todays, lastSeen, progress, activity, activeStudents] = await Promise.all([
    db.student.count({ where: { studioId: studio.id, status: { in: ["ACTIVE", "TRIAL"] } } }),
    db.student.count({ where: { studioId: studio.id, joinedAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
    db.attendance.groupBy({ by: ["date"], where: { studioId: studio.id, date: { gte: start28 } }, _count: true }),
    classesOn(studio.id, today),
    lastSeenMap(studio.id),
    rankProgress(studio.id, studio.timezone),
    db.activity.findMany({ where: { studioId: studio.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.student.findMany({ where: { studioId: studio.id, status: "ACTIVE" }, select: { id: true, firstName: true, lastName: true, joinedAt: true } }),
  ]);

  const byDay = new Map(checkins.map((c) => [c.date, c._count]));
  const days = Array.from({ length: 28 }, (_, i) => addDays(start28, i));
  const max = Math.max(1, ...days.map((d) => byDay.get(d) ?? 0));
  const last7 = days.slice(-7).reduce((n, d) => n + (byDay.get(d) ?? 0), 0);
  const ready = progress.filter((p) => p.student.readyAt).length;
  const waiting = progress.filter((p) => p.eligible && !p.student.readyAt).length;

  const missing = activeStudents
    .map((s) => {
      const seen = lastSeen.get(s.id);
      const joinedDays = Math.floor((Date.now() - s.joinedAt.getTime()) / 86400000);
      return { ...s, seen, gap: seen ? daysBetween(seen, today) : joinedDays };
    })
    .filter((s) => s.gap >= 14)
    .sort((a, b) => a.gap - b.gap);

  const hour = hourIn(studio.timezone);
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      {denied && <p className="alert-error mb-6">You don&apos;t have access to that page. Ask your studio owner.</p>}
      <PageHeader
        title={`${greeting}, ${user.name.split(" ")[0]}`}
        subtitle={`${formatDate(today)} · ${studio.name}`}
        actions={
          <>
            <Link href="/kiosk" className="btn"><ScanLine size={16} /> Kiosk</Link>
            <Link href="/app/students/new" className="btn-primary"><UserPlus size={16} /> Add student</Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active students" value={active} note={`+${joined30} joined in the last 30 days`} href="/app/students" />
        <Stat label="Check-ins, last 7 days" value={last7} note={`${(last7 / Math.max(1, active)).toFixed(1)} per student`} />
        <Stat label="Ready to test" value={ready} note={`${waiting} waiting for an instructor's OK`} href="/app/ranks" />
        <Stat label="Classes today" value={todays.length} note={`${todays.reduce((n, c) => n + c.checkedIn, 0)} checked in so far`} href="/app/today" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card">
            <div className="card-head"><h2 className="card-title">Check-ins, last 4 weeks</h2></div>
            <div className="px-5 pb-4 pt-6">
              <div className="flex h-36 items-end gap-1">
                {days.map((d) => {
                  const n = byDay.get(d) ?? 0;
                  return (
                    <div key={d} className="group relative flex-1" title={`${formatDate(d, { month: "short", day: "numeric" })}: ${n}`}>
                      <div
                        className={`w-full rounded-t ${n ? "bg-brand" : "bg-slate-200"} transition group-hover:opacity-80`}
                        style={{ height: `${Math.max(3, (n / max) * 136)}px` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted">
                <span>{formatDate(start28, { month: "short", day: "numeric" })}</span>
                <span>Today</span>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Today&apos;s classes</h2>
              <Link href="/app/schedule" className="link text-sm">Full schedule</Link>
            </div>
            {todays.length ? (
              <div className="divide-y divide-line">{todays.map((c) => <ClassRow key={c.id} c={c} date={today} />)}</div>
            ) : (
              <Empty title="No classes today">Enjoy the day off.</Empty>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Haven&apos;t seen in a while <Pill tone="amber">{missing.length}</Pill></h2>
            </div>
            <p className="px-5 pt-4 text-sm text-muted">Active students with no class in 14+ days. A quick call now can save a cancellation later.</p>
            {missing.length ? (
              <ul className="divide-y divide-line">
                {missing.slice(0, 7).map((s) => (
                  <li key={s.id}>
                    <Link href={`/app/students/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <Avatar name={`${s.firstName} ${s.lastName}`} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{s.firstName} {s.lastName}</p>
                        <p className="text-sm text-muted">
                          {s.seen ? `Last class ${formatDate(s.seen, { month: "short", day: "numeric" })} (${s.gap} days ago)` : "No classes yet"}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Everyone's been in recently" />
            )}
            {missing.length > 7 && (
              <div className="border-t border-line px-5 py-3 text-center text-sm">
                <Link className="link" href="/app/students?sort=absent">See all {missing.length}</Link>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">Recent activity</h2>
              {(user.role === "OWNER" || user.role === "ADMIN") && <Link href="/app/activity" className="link text-sm">Activity log</Link>}
            </div>
            <ul className="divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-sm">{a.message}</p>
                  <p className="text-xs text-muted">{a.actor} · {relativeTime(a.createdAt)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

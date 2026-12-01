import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { atLeast, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ageOn, formatDate, formatTime, todayIn } from "@/lib/dates";
import { deleteStudent, newCode } from "@/app/actions/students";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Avatar, Empty, Pill, RankChip, StatusBadge } from "@/components/ui";

export const metadata = { title: "Student" };

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const s = await db.student.findFirst({
    where: { id, studioId: user.studioId },
    include: {
      family: { include: { guardians: { orderBy: { primary: "desc" } }, students: true } },
      rank: { include: { program: { include: { ranks: { orderBy: { order: "asc" } } } } } },
      readyBy: true,
      enrollments: { include: { program: true } },
      attendance: { include: { class: true }, orderBy: { date: "desc" }, take: 15 },
    },
  });
  if (!s) notFound();
  const today = todayIn(user.studio.timezone);
  const [total, sinceRank] = await Promise.all([
    db.attendance.count({ where: { studentId: s.id } }),
    s.rankSince ? db.attendance.count({ where: { studentId: s.id, date: { gte: todayIn(user.studio.timezone, s.rankSince) } } }) : 0,
  ]);
  const next = s.rank?.program.ranks.find((r) => r.order === s.rank!.order + 1);
  const siblings = s.family?.students.filter((x) => x.id !== s.id) ?? [];

  return (
    <>
      <Link href="/app/students" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft size={16} /> Students</Link>
      {sp.created && <p className="alert-ok mb-4">Student added. Their kiosk check-in code is <strong>{s.checkinCode}</strong>.</p>}
      {sp.saved && <p className="alert-ok mb-4">Changes saved.</p>}

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={`${s.firstName} ${s.lastName}`} size={14} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{s.firstName} {s.lastName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
            <StatusBadge status={s.status} />
            {s.birthDate && <span>Age {ageOn(s.birthDate, today)}</span>}
            <span>· Joined {s.joinedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/app/students/${s.id}/edit`} className="btn"><Pencil size={15} /> Edit</Link>
          {atLeast(user.role, "ADMIN") && (
            <form action={deleteStudent.bind(null, s.id)}>
              <ConfirmButton className="btn-danger" title="Delete student" message={`Delete ${s.firstName} ${s.lastName} and their attendance history? This can't be undone.`}><Trash2 size={15} /></ConfirmButton>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <section className="card p-5">
            <p className="text-sm text-muted">Kiosk check-in code</p>
            <div className="mt-1 flex items-center justify-between">
              <p className="font-mono text-3xl font-bold tracking-[0.3em]">{s.checkinCode}</p>
              <form action={newCode.bind(null, s.id)}>
                <button className="btn btn-sm"><RefreshCw size={13} /> New code</button>
              </form>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Rank</h2>
            {s.rank ? (
              <>
                <RankChip name={`${s.rank.name} · ${s.rank.program.name}`} color={s.rank.color} />
                {next ? (
                  <>
                    <div className="mt-4 flex justify-between text-sm">
                      <span className="text-muted">Towards {next.name}</span>
                      <span className="font-medium">{sinceRank} / {next.classesRequired} classes</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (sinceRank / Math.max(1, next.classesRequired)) * 100)}%` }} />
                    </div>
                    {s.readyAt && <p className="mt-3"><Pill tone="brand">Ready to test · signed off by {s.readyBy?.name ?? "staff"}</Pill></p>}
                    {s.readyNote && !s.readyAt && <p className="mt-3 text-sm text-warn">Note: {s.readyNote}</p>}
                  </>
                ) : (
                  <p className="mt-3 text-sm text-muted">Top rank in this program.</p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">No rank yet. <Link href={`/app/students/${s.id}/edit`} className="link">Set one</Link></p>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Programs</h2>
            <div className="flex flex-wrap gap-1.5">
              {s.enrollments.length
                ? s.enrollments.map((e) => <span key={e.programId} className="rounded-full px-2.5 py-0.5 text-sm font-medium text-white" style={{ background: e.program.color }}>{e.program.name}</span>)
                : <span className="text-sm text-muted">Not enrolled in a program.</span>}
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Family</h2>
              {s.family && <Link href={`/app/families/${s.family.id}`} className="link text-sm">Open</Link>}
            </div>
            {s.family ? (
              <ul className="space-y-2 text-sm">
                {s.family.guardians.map((g) => (
                  <li key={g.id}>
                    <p className="font-medium">{g.name}{g.primary && <span className="ml-2 text-xs text-muted">Primary</span>}</p>
                    <p className="text-muted">{[g.email, g.phone].filter(Boolean).join(" · ") || "No contact details"}</p>
                  </li>
                ))}
                {siblings.length > 0 && (
                  <li className="pt-2 text-muted">
                    Siblings: {siblings.map((x, i) => (
                      <span key={x.id}>{i > 0 && ", "}<Link className="link" href={`/app/students/${x.id}`}>{x.firstName}</Link></span>
                    ))}
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-sm text-muted">{[s.email, s.phone].filter(Boolean).join(" · ") || "Adult student, no family linked."}</p>
            )}
          </section>

          {s.notes && (
            <section className="card p-5">
              <h2 className="mb-2 font-semibold">Notes</h2>
              <p className="whitespace-pre-wrap text-sm">{s.notes}</p>
            </section>
          )}
        </div>

        <section className="card self-start">
          <div className="card-head">
            <h2 className="card-title">Attendance</h2>
            <span className="text-sm text-muted">{total} classes total</span>
          </div>
          {s.attendance.length ? (
            <ul className="divide-y divide-line">
              {s.attendance.map((a) => (
                <li key={a.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span>
                    <span className="font-medium">{a.class.name}</span>
                    <span className="text-muted"> · {formatTime(a.class.startMinutes)}</span>
                  </span>
                  <span className="text-muted">{formatDate(a.date, { weekday: "short", month: "short", day: "numeric" })}{a.source === "kiosk" && " · kiosk"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No classes yet">Check in at the kiosk or mark them present from the schedule.</Empty>
          )}
        </section>
      </div>
    </>
  );
}

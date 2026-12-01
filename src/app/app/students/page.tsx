import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import type { Prisma, StudentStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ageOn, daysBetween, todayIn } from "@/lib/dates";
import { lastSeenMap } from "@/lib/queries";
import { Avatar, Empty, FilterChips, PageHeader, RankChip, StatusBadge } from "@/components/ui";

export const metadata = { title: "Students" };

type SP = { status?: string; program?: string; q?: string; sort?: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { studio } = await requireUser();
  const sp = await searchParams;
  const status = sp.status ?? "current";
  const program = sp.program ?? "all";
  const sort = sp.sort ?? "name";
  const q = sp.q?.trim() ?? "";
  const today = todayIn(studio.timezone);

  const statusWhere: Prisma.StudentWhereInput =
    status === "current" ? { status: { in: ["ACTIVE", "TRIAL", "ON_HOLD"] } } : status === "all" ? {} : { status: status.toUpperCase() as StudentStatus };

  const where: Prisma.StudentWhereInput = {
    studioId: studio.id,
    ...statusWhere,
    ...(program !== "all" ? { enrollments: { some: { programId: program } } } : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { checkinCode: q },
            { family: { guardians: { some: { name: { contains: q, mode: "insensitive" } } } } },
          ],
        }
      : {}),
  };

  const [students, counts, programs, lastSeen] = await Promise.all([
    db.student.findMany({
      where,
      include: { family: true, rank: true, enrollments: { include: { program: true } } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    db.student.groupBy({ by: ["status"], where: { studioId: studio.id }, _count: true }),
    db.program.findMany({ where: { studioId: studio.id }, orderBy: { name: "asc" } }),
    lastSeenMap(studio.id),
  ]);

  const count = (s: StudentStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const rows = students.map((s) => {
    const seen = lastSeen.get(s.id);
    return { ...s, seen, gap: seen ? daysBetween(seen, today) : Infinity };
  });
  if (sort === "absent") rows.sort((a, b) => b.gap - a.gap);
  if (sort === "rank") rows.sort((a, b) => (b.rank?.order ?? -1) - (a.rank?.order ?? -1));

  const href = (patch: Partial<SP>) => {
    const next = { status, program, sort, q, ...patch };
    const params = new URLSearchParams();
    if (next.status !== "current") params.set("status", next.status);
    if (next.program !== "all") params.set("program", next.program);
    if (next.sort !== "name") params.set("sort", next.sort);
    if (next.q) params.set("q", next.q);
    const s = params.toString();
    return `/app/students${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={`${count("ACTIVE")} active · ${count("TRIAL")} on trial`}
        actions={<Link href="/app/students/new" className="btn-primary"><UserPlus size={16} /> Add student</Link>}
      />

      <div className="mb-4 space-y-3">
        <FilterChips
          current={status}
          build={(v) => href({ status: v })}
          options={[
            { value: "current", label: `Current (${count("ACTIVE") + count("TRIAL") + count("ON_HOLD")})` },
            { value: "active", label: `Active (${count("ACTIVE")})` },
            { value: "trial", label: `Trial (${count("TRIAL")})` },
            { value: "on_hold", label: `On hold (${count("ON_HOLD")})` },
            { value: "inactive", label: `Inactive (${count("INACTIVE")})` },
            { value: "all", label: "All" },
          ]}
        />
        <form className="flex flex-wrap gap-2" action="/app/students">
          {status !== "current" && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" name="q" defaultValue={q} placeholder="Search name, parent or check-in code" />
          </div>
          <select className="input w-auto" name="program" defaultValue={program}>
            <option value="all">All programs</option>
            {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="input w-auto" name="sort" defaultValue={sort}>
            <option value="name">Sort: name</option>
            <option value="rank">Sort: rank</option>
            <option value="absent">Sort: longest absent</option>
          </select>
          <button className="btn">Apply</button>
        </form>
      </div>

      <section className="card overflow-x-auto">
        {rows.length ? (
          <table className="table min-w-[720px]">
            <thead>
              <tr><th>Student</th><th>Age</th><th>Programs</th><th>Rank</th><th>Last class</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td>
                    <Link href={`/app/students/${s.id}`} className="flex items-center gap-3">
                      <Avatar name={`${s.firstName} ${s.lastName}`} />
                      <span>
                        <span className="block font-medium">{s.firstName} {s.lastName}</span>
                        <span className="block text-xs text-muted">{[s.family?.name, `code ${s.checkinCode}`].filter(Boolean).join(" · ")}</span>
                      </span>
                    </Link>
                  </td>
                  <td>{s.birthDate ? ageOn(s.birthDate, today) : "—"}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {s.enrollments.map((e) => (
                        <span key={e.programId} className="rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ background: e.program.color }}>{e.program.name}</span>
                      ))}
                    </div>
                  </td>
                  <td>{s.rank ? <RankChip name={s.rank.name} color={s.rank.color} /> : <span className="text-muted">No rank</span>}</td>
                  <td className={s.gap >= 14 && s.gap !== Infinity ? "text-warn" : "text-muted"}>
                    {s.seen ? (s.gap === 0 ? "Today" : `${s.gap} days ago`) : "Never"}
                  </td>
                  <td><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title={q ? `No students match "${q}"` : "No students here yet"}>
            <Link className="link" href="/app/students/new">Add a student</Link>
          </Empty>
        )}
      </section>
    </>
  );
}

import Link from "next/link";
import { atLeast, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rankProgress } from "@/lib/queries";
import { clearReady, markReady, notYet, promote } from "@/app/actions/ranks";
import { Empty, FilterChips, PageHeader, Pill, RankChip } from "@/components/ui";

export const metadata = { title: "Ranks & progress" };

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}

export default async function RanksPage({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const user = await requireUser();
  const program = (await searchParams).program ?? "all";
  const canSign = atLeast(user.role, "INSTRUCTOR");
  const [programs, progress] = await Promise.all([
    db.program.findMany({ where: { studioId: user.studioId, ranks: { some: {} } }, orderBy: { name: "asc" } }),
    rankProgress(user.studioId, user.studio.timezone, program === "all" ? undefined : program),
  ]);

  const waiting = progress.filter((p) => p.eligible && !p.student.readyAt);
  const ready = progress.filter((p) => p.student.readyAt);
  const working = progress.filter((p) => !p.eligible && !p.student.readyAt).sort((a, b) => b.classes / b.required - a.classes / a.required);
  const name = (p: (typeof progress)[number]) => `${p.student.firstName} ${p.student.lastName}`;

  return (
    <>
      <PageHeader title="Ranks & progress" subtitle="Classes make a student eligible. An instructor decides who's ready to test." />
      <div className="mb-5">
        <FilterChips
          current={program}
          build={(v) => (v === "all" ? "/app/ranks" : `/app/ranks?program=${v}`)}
          options={[{ value: "all", label: "All programs" }, ...programs.map((p) => ({ value: p.id, label: p.name }))]}
        />
      </div>

      <div className="space-y-6">
        <section className="card overflow-x-auto">
          <div className="card-head">
            <div>
              <h2 className="card-title">Waiting for your OK <Pill tone="amber">{waiting.length}</Pill></h2>
              <p className="text-sm text-muted">They have enough classes. Are they ready to test?</p>
            </div>
          </div>
          {waiting.length ? (
            <table className="table min-w-[760px]">
              <thead><tr><th>Student</th><th>Next rank</th><th>Classes</th><th></th></tr></thead>
              <tbody>
                {waiting.map((p) => (
                  <tr key={p.student.id}>
                    <td>
                      <Link href={`/app/students/${p.student.id}`} className="font-medium hover:text-brand">{name(p)}</Link>
                      {p.student.readyNote && <p className="text-xs text-warn">Last time: {p.student.readyNote}</p>}
                    </td>
                    <td><RankChip name={p.next!.name} color={p.next!.color} /></td>
                    <td>{p.classes} / {p.required}</td>
                    <td>
                      {canSign && (
                        <div className="flex flex-wrap justify-end gap-2">
                          <form action={markReady.bind(null, p.student.id)}><button className="btn-primary btn-sm">Ready</button></form>
                          <form action={notYet.bind(null, p.student.id)} className="flex gap-1">
                            <input name="note" className="input w-44 py-1 text-xs" placeholder="What to work on (optional)" />
                            <button className="btn btn-sm">Not yet</button>
                          </form>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty title="Nobody waiting">Students appear here once they reach the class count for their next rank.</Empty>
          )}
        </section>

        <section className="card overflow-x-auto">
          <div className="card-head"><h2 className="card-title">Ready to test <Pill tone="brand">{ready.length}</Pill></h2></div>
          {ready.length ? (
            <table className="table min-w-[760px]">
              <thead><tr><th>Student</th><th>Now</th><th>Next</th><th>Signed off</th><th></th></tr></thead>
              <tbody>
                {ready.map((p) => (
                  <tr key={p.student.id}>
                    <td><Link href={`/app/students/${p.student.id}`} className="font-medium hover:text-brand">{name(p)}</Link></td>
                    <td><RankChip name={p.current.name} color={p.current.color} /></td>
                    <td><RankChip name={p.next!.name} color={p.next!.color} /></td>
                    <td className="text-muted">{p.student.readyBy?.name ?? "Staff"}, {p.student.readyAt!.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
                    <td>
                      {canSign && (
                        <div className="flex justify-end gap-2">
                          <form action={promote.bind(null, p.student.id)}><button className="btn-primary btn-sm">Passed: promote</button></form>
                          <form action={clearReady.bind(null, p.student.id)}><button className="btn btn-sm">Undo</button></form>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty title="No one signed off yet" />
          )}
        </section>

        <section className="card overflow-x-auto">
          <div className="card-head"><h2 className="card-title">Working towards their next rank</h2></div>
          {working.length ? (
            <table className="table min-w-[640px]">
              <thead><tr><th>Student</th><th>Now</th><th>Next</th><th>Progress</th></tr></thead>
              <tbody>
                {working.map((p) => (
                  <tr key={p.student.id}>
                    <td><Link href={`/app/students/${p.student.id}`} className="font-medium hover:text-brand">{name(p)}</Link></td>
                    <td><RankChip name={p.current.name} color={p.current.color} /></td>
                    <td><RankChip name={p.next!.name} color={p.next!.color} /></td>
                    <td><div className="flex items-center gap-3"><Bar value={p.classes} max={p.required} /><span className="text-sm text-muted">{p.classes} / {p.required}</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty title="No students in progress" />
          )}
        </section>
      </div>
    </>
  );
}

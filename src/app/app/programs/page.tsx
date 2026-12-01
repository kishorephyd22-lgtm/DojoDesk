import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { atLeast, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatTime, WEEKDAYS } from "@/lib/dates";
import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Programs & classes" };

export default async function ProgramsPage() {
  const user = await requireUser();
  const admin = atLeast(user.role, "ADMIN");
  const programs = await db.program.findMany({
    where: { studioId: user.studioId },
    include: {
      classes: { include: { instructor: true, location: true }, orderBy: { startMinutes: "asc" } },
      ranks: { orderBy: { order: "asc" } },
      _count: { select: { enrollments: { where: { student: { status: { in: ["ACTIVE", "TRIAL"] } } } } } },
    },
    orderBy: { name: "asc" },
  });
  const days = (w: number[]) => [...w].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS[d]).join(", ");

  return (
    <>
      <PageHeader
        title="Programs & classes"
        subtitle="A program is what a student signs up for. Classes are its weekly time slots."
        actions={admin && <Link href="/app/programs/new" className="btn-primary"><Plus size={16} /> New program</Link>}
      />
      {!programs.length && (
        <section className="card"><Empty title="No programs yet">Create your first program, like &quot;Kids Karate&quot; or &quot;Adult Ballet&quot;.</Empty></section>
      )}
      <div className="space-y-5">
        {programs.map((p) => (
          <section key={p.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4" style={{ borderTop: `4px solid ${p.color}` }}>
              <div className="flex-1">
                <h2 className="text-lg font-semibold">{p.name}</h2>
                <p className="text-sm text-muted">
                  {[`${p._count.enrollments} students`,
                    p.minAge != null && `ages ${p.minAge}–${p.maxAge ?? ""}`,
                    p.ranks.length ? `${p.ranks.length} ranks` : "No ranks"].filter(Boolean).join(" · ")}
                </p>
              </div>
              {p.ranks.length > 0 && (
                <div className="hidden gap-0.5 sm:flex" title={p.ranks.map((r) => r.name).join(" → ")}>
                  {p.ranks.map((r) => <span key={r.id} className="h-3 w-5 rounded-sm ring-1 ring-black/10" style={{ background: r.color }} />)}
                </div>
              )}
              {admin && (
                <div className="flex gap-2">
                  <Link href={`/app/programs/${p.id}`} className="btn btn-sm"><Pencil size={13} /> Edit</Link>
                  <Link href={`/app/programs/${p.id}/class`} className="btn btn-sm"><Plus size={13} /> Add class</Link>
                </div>
              )}
            </div>
            {p.classes.length ? (
              <ul className="divide-y divide-line">
                {p.classes.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <div className="flex-1">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-muted">
                        {[days(c.weekdays), `${formatTime(c.startMinutes)}–${formatTime(c.startMinutes + c.durationMin)}`, c.instructor?.name, c.location?.name, `max ${c.capacity}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {admin && <Link href={`/app/programs/${p.id}/class?classId=${c.id}`} className="btn btn-sm">Edit</Link>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-sm text-muted">No classes yet.</p>
            )}
            {p.description && <p className="border-t border-line bg-slate-50 px-5 py-3 text-sm text-muted">{p.description}</p>}
          </section>
        ))}
      </div>
    </>
  );
}

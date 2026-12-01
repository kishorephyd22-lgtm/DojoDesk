import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, UserPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { makePrimary, removeGuardian, renameFamily } from "@/app/actions/families";
import { Avatar, Empty, RankChip, StatusBadge } from "@/components/ui";
import { GuardianForm } from "./GuardianForm";

export const metadata = { title: "Family" };

export default async function FamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const f = await db.family.findFirst({
    where: { id, studioId: user.studioId },
    include: { guardians: { orderBy: [{ primary: "desc" }, { name: "asc" }] }, students: { include: { rank: true }, orderBy: { firstName: "asc" } } },
  });
  if (!f) notFound();

  return (
    <>
      <Link href="/app/families" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft size={16} /> Families</Link>
      <form action={renameFamily.bind(null, f.id)} className="mb-6 flex flex-wrap items-center gap-2">
        <input name="name" defaultValue={f.name} className="min-w-0 rounded-lg border border-transparent bg-transparent px-1 text-2xl font-bold tracking-tight hover:border-line focus:border-brand focus:outline-none sm:text-3xl" aria-label="Family name" />
        <button className="btn btn-sm">Rename</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card self-start">
          <div className="card-head"><h2 className="card-title">Parents & guardians</h2></div>
          {f.guardians.length ? (
            <ul className="divide-y divide-line">
              {f.guardians.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <Avatar name={g.name} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{g.name}{g.primary && <span className="ml-2 text-xs text-brand">Primary contact</span>}</p>
                    <p className="text-sm text-muted">{[g.email, g.phone].filter(Boolean).join(" · ") || "No contact details"}</p>
                  </div>
                  {!g.primary && (
                    <form action={makePrimary.bind(null, f.id, g.id)}><button className="btn btn-sm">Make primary</button></form>
                  )}
                  <form action={removeGuardian.bind(null, f.id, g.id)}><button className="btn btn-sm">Remove</button></form>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No guardians yet" />
          )}
          <GuardianForm familyId={f.id} />
        </section>

        <section className="card self-start">
          <div className="card-head">
            <h2 className="card-title">Students</h2>
            <Link href={`/app/students/new?family=${f.id}`} className="btn btn-sm"><UserPlus size={14} /> Add child</Link>
          </div>
          {f.students.length ? (
            <ul className="divide-y divide-line">
              {f.students.map((s) => (
                <li key={s.id}>
                  <Link href={`/app/students/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <Avatar name={`${s.firstName} ${s.lastName}`} />
                    <span className="flex-1 font-medium">{s.firstName} {s.lastName}</span>
                    {s.rank && <RankChip name={s.rank.name} color={s.rank.color} />}
                    <StatusBadge status={s.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No students in this family" />
          )}
        </section>
      </div>
    </>
  );
}

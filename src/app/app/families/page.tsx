import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Families" };

export default async function FamiliesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { studio } = await requireUser();
  const q = (await searchParams).q?.trim() ?? "";
  const families = await db.family.findMany({
    where: {
      studioId: studio.id,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { guardians: { some: { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } } },
              { students: { some: { firstName: { contains: q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
    include: { guardians: { orderBy: { primary: "desc" } }, students: { orderBy: { firstName: "asc" } } },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <PageHeader
        title="Families"
        subtitle="Parents and guardians, with every child they've enrolled."
        actions={<Link href="/app/students/new" className="btn-primary"><UserPlus size={16} /> Add student</Link>}
      />
      <form className="relative mb-4 max-w-md" action="/app/families">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-9" name="q" defaultValue={q} placeholder="Search family, parent, email or child" />
      </form>
      <section className="card overflow-x-auto">
        {families.length ? (
          <table className="table min-w-[640px]">
            <thead><tr><th>Family</th><th>Parents / guardians</th><th>Students</th></tr></thead>
            <tbody>
              {families.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50">
                  <td><Link href={`/app/families/${f.id}`} className="font-medium hover:text-brand">{f.name}</Link></td>
                  <td>
                    {f.guardians.map((g) => (
                      <p key={g.id}>{g.name} {g.email && <span className="text-muted">{g.email}</span>}</p>
                    ))}
                    {!f.guardians.length && <span className="text-muted">None added</span>}
                  </td>
                  <td>
                    {f.students.map((s, i) => (
                      <span key={s.id}>{i > 0 && ", "}<Link href={`/app/students/${s.id}`} className="link">{s.firstName}</Link></span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title={q ? `No families match "${q}"` : "No families yet"}>Families are created when you add a student.</Empty>
        )}
      </section>
    </>
  );
}

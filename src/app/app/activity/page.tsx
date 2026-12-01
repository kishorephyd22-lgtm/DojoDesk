import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Activity log" };
const PAGE = 50;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireRole("ADMIN");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [rows, total] = await Promise.all([
    db.activity.findMany({ where: { studioId: user.studioId }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    db.activity.count({ where: { studioId: user.studioId } }),
  ]);
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: user.studio.timezone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <PageHeader title="Activity log" subtitle="Who did what in your studio, and when." />
      <section className="card">
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                <span>{a.message}</span>
                <span className="text-muted">{a.actor} · {fmt.format(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="Nothing yet" />
        )}
      </section>
      <div className="mt-4 flex justify-between text-sm">
        {page > 1 ? <Link className="link" href={`/app/activity?page=${page - 1}`}>Newer</Link> : <span />}
        {page * PAGE < total && <Link className="link" href={`/app/activity?page=${page + 1}`}>Older</Link>}
      </div>
    </>
  );
}

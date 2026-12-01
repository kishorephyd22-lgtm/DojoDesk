import Link from "next/link";
import { CalendarDays, ScanLine } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDate, todayIn } from "@/lib/dates";
import { classesOn } from "@/lib/queries";
import { Empty, PageHeader } from "@/components/ui";
import { ClassRow } from "@/components/ClassRow";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const { studio } = await requireUser();
  const today = todayIn(studio.timezone);
  const classes = await classesOn(studio.id, today);
  return (
    <>
      <PageHeader
        title="Today"
        subtitle={`${formatDate(today)} · ${classes.length} ${classes.length === 1 ? "class" : "classes"}`}
        actions={
          <>
            <Link href="/kiosk" className="btn"><ScanLine size={16} /> Open kiosk</Link>
            <Link href="/app/schedule" className="btn"><CalendarDays size={16} /> Week view</Link>
          </>
        }
      />
      <section className="card">
        {classes.length ? (
          <div className="divide-y divide-line">{classes.map((c) => <ClassRow key={c.id} c={c} date={today} detail />)}</div>
        ) : (
          <Empty title="No classes today">
            <Link className="link" href="/app/programs">Add classes</Link> to build your weekly schedule.
          </Empty>
        )}
      </section>
    </>
  );
}

import Link from "next/link";
import { Award, CalendarDays, ScanLine, Users } from "lucide-react";
import { Logo } from "@/components/Logo";

const FEATURES = [
  { icon: CalendarDays, title: "Schedule & attendance", body: "A weekly timetable for every program. Tap names to take attendance in seconds." },
  { icon: ScanLine, title: "Check-in kiosk", body: "Students type a 4-digit code on a tablet at the door. Attendance fills itself in." },
  { icon: Award, title: "Belts & progress", body: "Classes make students eligible. Instructors sign off on who's ready to test." },
  { icon: Users, title: "Students & families", body: "Siblings, parents and contact details in one place, with search that just works." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className="btn">Sign in</Link>
          <Link href="/signup" className="btn-primary">Start free</Link>
        </nav>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 text-center sm:pt-24">
          <p className="mx-auto mb-4 w-fit rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand-dark">For martial arts, dance and class-based studios</p>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">Teach the class. We&apos;ll keep the books.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            DojoDesk runs your timetable, check-ins, families and belt progress, so you can spend your evenings on the mat
            instead of in spreadsheets.
          </p>
          <div className="mt-10 flex justify-center gap-3">
            <Link href="/signup" className="btn-primary px-6 py-3 text-base">Set up your studio</Link>
            <Link href="/login" className="btn px-6 py-3 text-base">Sign in</Link>
          </div>
        </section>
        <section className="border-t border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand"><f.icon size={20} /></span>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted">© {new Date().getFullYear()} DojoDesk</footer>
    </div>
  );
}

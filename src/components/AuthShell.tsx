import Link from "next/link";
import { Logo } from "./Logo";

const LADDER = ["#e5e7eb", "#facc15", "#fb923c", "#22c55e", "#3b82f6", "#92400e", "#111827"];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.1fr] bg-white">
      <section className="hidden lg:flex flex-col justify-between bg-ink text-white p-12">
        <Link href="/"><Logo light /></Link>
        <div>
          <h2 className="text-4xl font-bold leading-tight tracking-tight max-w-md">
            Teach the class. We&apos;ll keep the books.
          </h2>
          <p className="mt-4 text-white/70 max-w-md">
            Schedules, families, attendance and belt progress for martial arts, dance and any studio
            that teaches in classes.
          </p>
          <div className="mt-10 flex gap-2" aria-hidden>
            {LADDER.map((c) => (
              <span key={c} className="h-2 w-10 rounded-full ring-1 ring-white/20" style={{ background: c }} />
            ))}
          </div>
        </div>
        <p className="text-sm text-white/50">© {new Date().getFullYear()} DojoDesk</p>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8"><Logo /></div>
          {children}
        </div>
      </section>
    </div>
  );
}

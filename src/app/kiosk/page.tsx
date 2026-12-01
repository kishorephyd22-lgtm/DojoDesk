import Link from "next/link";
import { X } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatTime, todayIn } from "@/lib/dates";
import { classesOn } from "@/lib/queries";
import { Keypad } from "./Keypad";

export const metadata = { title: "Check in" };

export default async function KioskPage() {
  const { studio } = await requireUser();
  const classes = await classesOn(studio.id, todayIn(studio.timezone));
  return (
    <div className="flex min-h-screen flex-col bg-sidebar text-white">
      <header className="flex items-center justify-between px-6 py-5">
        <p className="text-lg font-semibold">{studio.name}</p>
        <Link href="/app/today" className="flex items-center gap-1 text-sm text-white/40 hover:text-white" title="Exit kiosk (staff)">
          <X size={16} /> Exit
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-12 px-6 pb-10 lg:flex-row lg:gap-24">
        <Keypad />
        {classes.length > 0 && (
          <aside className="w-full max-w-xs">
            <p className="mb-3 text-sm uppercase tracking-wide text-white/40">Today&apos;s classes</p>
            <ul className="space-y-2">
              {classes.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
                  <span className="h-8 w-1.5 rounded-full" style={{ background: c.program.color }} />
                  <span>
                    <span className="block font-semibold">{formatTime(c.startMinutes)}</span>
                    <span className="block text-sm text-white/60">{c.name}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </main>
    </div>
  );
}

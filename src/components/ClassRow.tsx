import Link from "next/link";
import { Users } from "lucide-react";
import { formatTime } from "@/lib/dates";

type C = {
  id: string; name: string; startMinutes: number; checkedIn: number; enrolled: number; capacity: number;
  program: { color: string; name: string }; instructor: { name: string } | null; location: { name: string } | null;
};

export function ClassRow({ c, date, detail = false }: { c: C; date: string; detail?: boolean }) {
  return (
    <Link href={`/app/schedule/${c.id}?date=${date}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: c.program.color }}>
        <Users size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{formatTime(c.startMinutes)} · {c.name}</p>
        <p className="truncate text-sm text-muted">
          {[detail && c.program.name, c.instructor?.name, detail && c.location?.name, `${c.enrolled} enrolled`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
        {c.checkedIn} checked in
      </span>
    </Link>
  );
}

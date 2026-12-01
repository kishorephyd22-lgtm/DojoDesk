"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { markAllPresent, setAttendance } from "@/app/actions/attendance";

type Row = { id: string; name: string; rank?: { name: string; color: string } | null; trial: boolean; present: boolean; kiosk: boolean };

export function AttendanceList({ classId, date, rows }: { classId: string; date: string; rows: Row[] }) {
  const [pending, start] = useTransition();
  const [optimistic, toggle] = useOptimistic(rows, (state, id: string | "all") =>
    state.map((r) => (id === "all" || r.id === id ? { ...r, present: id === "all" ? true : !r.present } : r)),
  );
  const present = optimistic.filter((r) => r.present).length;

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">{present} of {optimistic.length} present</h2>
        <button
          className="btn btn-sm"
          disabled={pending || present === optimistic.length}
          onClick={() => start(async () => { toggle("all"); await markAllPresent(classId, date, rows.map((r) => r.id)); })}
        >
          Mark everyone present
        </button>
      </div>
      <ul className="divide-y divide-line">
        {optimistic.map((r) => (
          <li key={r.id}>
            <button
              className="flex w-full items-center gap-4 px-5 py-3 text-left transition hover:bg-slate-50"
              onClick={() => start(async () => { toggle(r.id); await setAttendance(classId, date, r.id, !r.present); })}
              aria-pressed={r.present}
            >
              <span className={`grid h-7 w-7 place-items-center rounded-full border-2 transition ${r.present ? "border-brand bg-brand text-white" : "border-slate-300"}`}>
                {r.present && <Check size={16} strokeWidth={3} />}
              </span>
              <span className="flex-1">
                <span className="font-medium">{r.name}</span>
                {r.trial && <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700">Trial</span>}
              </span>
              {r.kiosk && r.present && <span className="text-xs text-muted">via kiosk</span>}
              {r.rank && (
                <span className="flex items-center gap-1.5 text-sm text-muted">
                  <span className="h-3 w-6 rounded-sm ring-1 ring-black/15" style={{ background: r.rank.color }} />
                  {r.rank.name}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/actions/programs";

const DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]] as const;

export function ClassForm({
  action,
  staff,
  locations,
  initial,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  staff: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  initial: { name: string; start: string; durationMin: number; capacity: number; weekdays: number[]; instructorId: string; locationId: string };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="card space-y-5 p-5 sm:p-6">
      {state?.error && <p className="alert-error">{state.error}</p>}
      <div><label className="label" htmlFor="name">Class name</label><input className="input" id="name" name="name" defaultValue={initial.name} required /></div>
      <div>
        <p className="label">Days</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map(([v, l]) => (
            <label key={v} className="chip cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-dark">
              <input type="checkbox" name="weekdays" value={v} defaultChecked={initial.weekdays.includes(v)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="start">Start time</label><input className="input" id="start" name="start" type="time" defaultValue={initial.start} required /></div>
        <div><label className="label" htmlFor="durationMin">Length (minutes)</label><input className="input" id="durationMin" name="durationMin" type="number" min={5} defaultValue={initial.durationMin} required /></div>
        <div><label className="label" htmlFor="capacity">Max students</label><input className="input" id="capacity" name="capacity" type="number" min={1} defaultValue={initial.capacity} required /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="instructorId">Instructor</label>
          <select className="input" id="instructorId" name="instructorId" defaultValue={initial.instructorId}>
            <option value="">Unassigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="locationId">Room</label>
          <select className="input" id="locationId" name="locationId" defaultValue={initial.locationId}>
            <option value="">None</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Link href="/app/programs" className="btn">Cancel</Link>
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save class"}</button>
      </div>
    </form>
  );
}

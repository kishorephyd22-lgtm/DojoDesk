"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import type { FormState } from "@/app/actions/programs";

type Rank = { id?: string; name: string; color: string; classesRequired: number; key: string };

const BELTS: [string, string][] = [
  ["White", "#f1f5f9"], ["Yellow", "#facc15"], ["Orange", "#fb923c"], ["Green", "#22c55e"],
  ["Blue", "#3b82f6"], ["Purple", "#8b5cf6"], ["Brown", "#92400e"], ["Black", "#111827"],
];

export function ProgramForm({
  action,
  initial,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  initial?: { name: string; description: string; color: string; minAge: number | null; maxAge: number | null; ranks: Omit<Rank, "key">[] };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [ranks, setRanks] = useState<Rank[]>((initial?.ranks ?? []).map((r, i) => ({ ...r, key: `r${i}` })));
  const update = (i: number, patch: Partial<Rank>) => setRanks((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) =>
    setRanks((rs) => { const c = [...rs]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && <p className="alert-error">{state.error}</p>}
      <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2"><label className="label" htmlFor="name">Program name</label><input className="input" id="name" name="name" defaultValue={initial?.name} required placeholder="Kids Karate" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="description">Description</label><input className="input" id="description" name="description" defaultValue={initial?.description} placeholder="Ages 7–12. Forms, sparring basics and confidence." /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label" htmlFor="minAge">Min age</label><input className="input" id="minAge" name="minAge" type="number" min={0} defaultValue={initial?.minAge ?? ""} /></div>
          <div><label className="label" htmlFor="maxAge">Max age</label><input className="input" id="maxAge" name="maxAge" type="number" min={0} defaultValue={initial?.maxAge ?? ""} /></div>
        </div>
        <div><label className="label" htmlFor="color">Colour</label><input className="h-10 w-20 cursor-pointer rounded-lg border border-line" id="color" name="color" type="color" defaultValue={initial?.color ?? "#2563eb"} /></div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Rank ladder</h2>
            <p className="text-sm text-muted">In order, lowest first. &quot;Classes&quot; is how many classes at the previous rank make a student eligible.</p>
          </div>
          {!ranks.length && (
            <button type="button" className="btn btn-sm" onClick={() => setRanks(BELTS.map(([name, color], i) => ({ name, color, classesRequired: i ? 16 + i * 4 : 0, key: `b${i}` })))}>
              Use standard belts
            </button>
          )}
        </div>
        <div className="space-y-2">
          {ranks.map((r, i) => (
            <div key={r.key} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="rankId" value={r.id ?? ""} />
              <input type="color" name="rankColor" value={r.color} onChange={(e) => update(i, { color: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-line" aria-label="Rank colour" />
              <input className="input min-w-0 flex-1" name="rankName" value={r.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="Rank name" />
              <input className="input w-24" name="rankClasses" type="number" min={0} value={r.classesRequired} onChange={(e) => update(i, { classesRequired: Number(e.target.value) })} aria-label="Classes required" disabled={i === 0} />
              {i === 0 && <input type="hidden" name="rankClasses" value={0} />}
              <button type="button" className="btn btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={13} /></button>
              <button type="button" className="btn btn-sm" onClick={() => move(i, 1)} disabled={i === ranks.length - 1} aria-label="Move down"><ArrowDown size={13} /></button>
              <button type="button" className="btn btn-sm" onClick={() => setRanks((rs) => rs.filter((_, j) => j !== i))} aria-label="Remove rank"><X size={13} /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-sm mt-3" onClick={() => setRanks((rs) => [...rs, { name: "", color: "#94a3b8", classesRequired: 20, key: `n${Date.now()}` }])}>
          <Plus size={13} /> Add rank
        </button>
      </section>

      <div className="flex justify-end gap-2">
        <Link href="/app/programs" className="btn">Cancel</Link>
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save program"}</button>
      </div>
    </form>
  );
}

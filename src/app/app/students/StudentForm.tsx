"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/actions/students";

type Program = { id: string; name: string; ranks: { id: string; name: string }[] };
type Family = { id: string; name: string; guardians: string };
type Initial = {
  firstName?: string; lastName?: string; birthDate?: string; email?: string; phone?: string; notes?: string;
  status?: string; rankId?: string; familyId?: string; programIds?: string[];
};

export function StudentForm({
  action,
  programs,
  families,
  initial = {},
  cancelHref,
  submitLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  programs: Program[];
  families: Family[];
  initial?: Initial;
  cancelHref: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [familyMode, setFamilyMode] = useState<"existing" | "new" | "none">(
    initial.familyId ? "existing" : initial.firstName ? "none" : "new",
  );
  const [selected, setSelected] = useState<string[]>(initial.programIds ?? []);
  const rankPrograms = programs.filter((p) => selected.includes(p.id) && p.ranks.length);

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && <p className="alert-error">{state.error}</p>}

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Student</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="firstName">First name</label><input className="input" id="firstName" name="firstName" defaultValue={initial.firstName} required /></div>
          <div><label className="label" htmlFor="lastName">Last name</label><input className="input" id="lastName" name="lastName" defaultValue={initial.lastName} required /></div>
          <div><label className="label" htmlFor="birthDate">Date of birth</label><input className="input" id="birthDate" name="birthDate" type="date" defaultValue={initial.birthDate} /></div>
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select className="input" id="status" name="status" defaultValue={initial.status ?? "ACTIVE"}>
              <option value="ACTIVE">Active</option>
              <option value="TRIAL">Trial</option>
              <option value="ON_HOLD">On hold</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div><label className="label" htmlFor="email">Student email <span className="text-muted">(adults)</span></label><input className="input" id="email" name="email" type="email" defaultValue={initial.email} /></div>
          <div><label className="label" htmlFor="phone">Student phone</label><input className="input" id="phone" name="phone" type="tel" defaultValue={initial.phone} /></div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Programs & rank</h2>
        {programs.length ? (
          <div className="flex flex-wrap gap-2">
            {programs.map((p) => (
              <label key={p.id} className={`chip cursor-pointer ${selected.includes(p.id) ? "chip-on" : ""}`}>
                <input
                  type="checkbox"
                  name="programIds"
                  value={p.id}
                  className="sr-only"
                  checked={selected.includes(p.id)}
                  onChange={(e) => setSelected((s) => (e.target.checked ? [...s, p.id] : s.filter((x) => x !== p.id)))}
                />
                {p.name}
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No programs yet. <Link href="/app/programs" className="link">Create one</Link> first.</p>
        )}
        {rankPrograms.length > 0 && (
          <div className="mt-4 max-w-sm">
            <label className="label" htmlFor="rankId">Current rank</label>
            <select className="input" id="rankId" name="rankId" defaultValue={initial.rankId ?? ""}>
              <option value="">No rank yet</option>
              {rankPrograms.map((p) => (
                <optgroup key={p.id} label={p.name}>
                  {p.ranks.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Family</h2>
        <input type="hidden" name="familyMode" value={familyMode} />
        <div className="mb-4 flex flex-wrap gap-2">
          {families.length > 0 && (
            <button type="button" className={`chip ${familyMode === "existing" ? "chip-on" : ""}`} onClick={() => setFamilyMode("existing")}>Existing family</button>
          )}
          <button type="button" className={`chip ${familyMode === "new" ? "chip-on" : ""}`} onClick={() => setFamilyMode("new")}>New family</button>
          <button type="button" className={`chip ${familyMode === "none" ? "chip-on" : ""}`} onClick={() => setFamilyMode("none")}>Adult, no family</button>
        </div>
        {familyMode === "existing" && (
          <select className="input max-w-md" name="familyId" defaultValue={initial.familyId ?? ""} required>
            <option value="" disabled>Choose a family…</option>
            {families.map((f) => <option key={f.id} value={f.id}>{f.name}{f.guardians && ` (${f.guardians})`}</option>)}
          </select>
        )}
        {familyMode === "new" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="label" htmlFor="guardianName">Parent / guardian</label><input className="input" id="guardianName" name="guardianName" /></div>
            <div><label className="label" htmlFor="guardianEmail">Email</label><input className="input" id="guardianEmail" name="guardianEmail" type="email" /></div>
            <div><label className="label" htmlFor="guardianPhone">Phone</label><input className="input" id="guardianPhone" name="guardianPhone" type="tel" /></div>
          </div>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <label className="label" htmlFor="notes">Notes</label>
        <textarea className="input min-h-24" id="notes" name="notes" defaultValue={initial.notes} placeholder="Allergies, goals, anything instructors should know" />
      </section>

      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className="btn">Cancel</Link>
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );
}

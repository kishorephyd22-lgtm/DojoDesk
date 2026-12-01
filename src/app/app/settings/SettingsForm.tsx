"use client";

import { useActionState } from "react";
import { saveSettings, type FormState } from "@/app/actions/settings";

type S = { name: string; phone: string; address: string; classHours: string; timezone: string };

export function SettingsForm({ studio, timezones }: { studio: S; timezones: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, undefined);
  return (
    <form action={action} className="card space-y-4 p-5 sm:p-6">
      <h2 className="font-semibold">Studio details</h2>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {state?.ok && <p className="alert-ok">Saved.</p>}
      <div><label className="label" htmlFor="name">Studio name</label><input className="input" id="name" name="name" defaultValue={studio.name} required /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="phone">Phone</label><input className="input" id="phone" name="phone" defaultValue={studio.phone} /></div>
        <div>
          <label className="label" htmlFor="timezone">Timezone</label>
          <select className="input" id="timezone" name="timezone" defaultValue={studio.timezone}>
            {timezones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>)}
          </select>
        </div>
      </div>
      <div><label className="label" htmlFor="address">Address</label><input className="input" id="address" name="address" defaultValue={studio.address} /></div>
      <div><label className="label" htmlFor="classHours">Class hours</label><input className="input" id="classHours" name="classHours" defaultValue={studio.classHours} placeholder="Mon–Fri 4–9pm · Sat 9am–1pm" /></div>
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}

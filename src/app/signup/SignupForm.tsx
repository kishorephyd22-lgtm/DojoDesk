"use client";

import { useActionState, useEffect, useState } from "react";
import { signup } from "../actions/auth";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const [tz, setTz] = useState("America/New_York");
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <p className="alert-error">{state.error}</p>}
      <input type="hidden" name="timezone" value={tz} />
      <div>
        <label className="label" htmlFor="studio">Studio name</label>
        <input className="input" id="studio" name="studio" required placeholder="Riverside Karate" />
      </div>
      <div>
        <label className="label" htmlFor="name">Your name</label>
        <input className="input" id="name" name="name" autoComplete="name" required />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <p className="hint">At least 8 characters.</p>
      </div>
      <button className="btn-primary w-full py-2.5" disabled={pending}>{pending ? "Creating…" : "Create studio"}</button>
    </form>
  );
}

"use client";

import { useActionState, useEffect, useRef } from "react";
import { addStaff, type FormState } from "@/app/actions/team";

export function AddStaffForm({ canAddAdmin }: { canAddAdmin: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addStaff, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-4 p-5">
      <h2 className="font-semibold">Add someone</h2>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {state?.ok && <p className="alert-ok">{state.ok}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="s-name">Name</label><input className="input" id="s-name" name="name" required /></div>
        <div><label className="label" htmlFor="s-email">Email</label><input className="input" id="s-email" name="email" type="email" required /></div>
        <div><label className="label" htmlFor="s-title">Job title</label><input className="input" id="s-title" name="title" placeholder="Instructor" /></div>
        <div>
          <label className="label" htmlFor="s-role">Access</label>
          <select className="input" id="s-role" name="role" defaultValue="INSTRUCTOR">
            {canAddAdmin && <option value="ADMIN">Admin: everything except billing</option>}
            <option value="INSTRUCTOR">Instructor: classes, students, rank sign-off</option>
            <option value="FRONT_DESK">Front desk: check-in, students, families</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-pass">Temporary password</label>
          <input className="input" id="s-pass" name="password" type="text" minLength={8} required autoComplete="off" />
          <p className="hint">Share it with them privately.</p>
        </div>
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? "Adding…" : "Add to team"}</button>
    </form>
  );
}

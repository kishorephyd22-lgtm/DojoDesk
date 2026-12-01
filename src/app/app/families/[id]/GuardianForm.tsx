"use client";

import { useActionState, useEffect, useRef } from "react";
import { addGuardian, type FormState } from "@/app/actions/families";

export function GuardianForm({ familyId }: { familyId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addGuardian.bind(null, familyId), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-line p-5">
      <p className="text-sm font-medium">Add a parent or guardian</p>
      {state?.error && <p className="alert-error">{state.error}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <input className="input" name="name" placeholder="Name" required />
        <input className="input" name="email" type="email" placeholder="Email" />
        <input className="input" name="phone" type="tel" placeholder="Phone" />
      </div>
      <button className="btn btn-sm" disabled={pending}>Add</button>
    </form>
  );
}

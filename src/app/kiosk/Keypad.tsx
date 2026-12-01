"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Delete } from "lucide-react";
import { kioskCheckIn, type KioskResult } from "@/app/actions/kiosk";

export function Keypad() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<KioskResult | null>(null);
  const [pending, start] = useTransition();

  const submit = useCallback(
    (c: string, classId?: string) =>
      start(async () => {
        setResult(await kioskCheckIn(c, classId));
        setCode("");
      }),
    [],
  );

  const press = useCallback(
    (d: string) => {
      if (pending || code.length >= 4) return;
      const next = code + d;
      setResult(null);
      setCode(next);
      if (next.length === 4) submit(next);
    },
    [code, pending, submit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      if (e.key === "Backspace") setCode((c) => c.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  // Return to the keypad after showing a result.
  useEffect(() => {
    if (!result || result.kind === "choose") return;
    const t = setTimeout(() => setResult(null), result.kind === "done" ? 5000 : 4000);
    return () => clearTimeout(t);
  }, [result]);

  if (result?.kind === "done") {
    return (
      <div className="text-center">
        <p className="text-6xl">🎉</p>
        <h2 className="mt-4 text-4xl font-bold">{result.already ? `You're already in, ${result.name}!` : `Welcome, ${result.name}!`}</h2>
        <p className="mt-3 text-xl text-white/70">{result.className}</p>
        {result.rank && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2">
            <span className="h-3 w-8 rounded-sm ring-1 ring-white/30" style={{ background: result.rank.color }} /> {result.rank.name} belt
          </p>
        )}
        <p className="mt-4 text-white/60">Class #{result.total}. Have a great class!</p>
        <button className="mt-10 rounded-xl bg-white/10 px-6 py-3 text-lg hover:bg-white/20" onClick={() => setResult(null)}>Done</button>
      </div>
    );
  }

  if (result?.kind === "choose") {
    return (
      <div className="w-full max-w-md text-center">
        <h2 className="text-3xl font-bold">Hi {result.name}! Which class?</h2>
        <div className="mt-8 space-y-3">
          {result.classes.map((c) => (
            <button key={c.id} disabled={pending} onClick={() => submit(result.code, c.id)} className="block w-full rounded-2xl bg-white/10 px-6 py-5 text-xl font-medium hover:bg-white/20">
              {c.label}
            </button>
          ))}
        </div>
        <button className="mt-6 text-white/60 underline" onClick={() => setResult(null)}>Cancel</button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm text-center">
      <h2 className="text-3xl font-bold">Welcome!</h2>
      <p className="mt-2 text-white/60">Type your 4-digit code to check in.</p>
      <div className="my-8 flex justify-center gap-3" aria-live="polite">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-4 w-4 rounded-full transition ${i < code.length ? "bg-teal-400" : "bg-white/20"}`} />
        ))}
      </div>
      {result?.kind === "error" && <p className="mb-6 rounded-xl bg-red-500/20 px-4 py-3 text-red-100">{result.message}</p>}
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} onClick={() => press(d)} className="aspect-[4/3] rounded-2xl bg-white/10 text-3xl font-semibold transition hover:bg-white/20 active:scale-95">{d}</button>
        ))}
        <span />
        <button onClick={() => press("0")} className="aspect-[4/3] rounded-2xl bg-white/10 text-3xl font-semibold transition hover:bg-white/20 active:scale-95">0</button>
        <button onClick={() => setCode((c) => c.slice(0, -1))} className="grid aspect-[4/3] place-items-center rounded-2xl text-white/70 transition hover:bg-white/10" aria-label="Delete">
          <Delete size={28} />
        </button>
      </div>
      <p className="mt-8 text-sm text-white/40">Don&apos;t know your code? Ask the front desk.</p>
    </div>
  );
}

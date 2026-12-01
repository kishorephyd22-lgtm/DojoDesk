import Link from "next/link";
import type { StudentStatus } from "@prisma/client";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Avatar({ name, size = 9 }: { name: string; size?: 8 | 9 | 10 | 14 }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const dims = { 8: "h-8 w-8 text-xs", 9: "h-9 w-9 text-xs", 10: "h-10 w-10 text-sm", 14: "h-14 w-14 text-lg" }[size];
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full bg-slate-100 font-semibold text-slate-600 ${dims}`}>
      {initials}
    </span>
  );
}

const STATUS: Record<StudentStatus, [string, string]> = {
  ACTIVE: ["Active", "bg-emerald-50 text-emerald-700 ring-emerald-200"],
  TRIAL: ["Trial", "bg-sky-50 text-sky-700 ring-sky-200"],
  ON_HOLD: ["On hold", "bg-amber-50 text-amber-700 ring-amber-200"],
  INACTIVE: ["Inactive", "bg-slate-100 text-slate-600 ring-slate-200"],
};

export function StatusBadge({ status }: { status: StudentStatus }) {
  const [label, cls] = STATUS[status];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${cls}`}>{label}</span>;
}

export const STATUS_LABEL = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v[0]])) as Record<StudentStatus, string>;

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "amber" | "brand" | "red" }) {
  const cls = {
    slate: "bg-slate-100 text-slate-600",
    amber: "bg-amber-100 text-amber-800",
    brand: "bg-brand-soft text-brand-dark",
    red: "bg-red-50 text-red-700",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function RankChip({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="h-3 w-6 rounded-sm ring-1 ring-black/15" style={{ background: color }} />
      {name}
    </span>
  );
}

export function Stat({ label, value, note, href }: { label: string; value: React.ReactNode; note?: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="card block p-5 transition hover:border-slate-300">{body}</Link>
  ) : (
    <div className="card p-5">{body}</div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function FilterChips({
  options,
  current,
  build,
}: {
  options: { value: string; label: string }[];
  current: string;
  build: (value: string) => string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Link key={o.value} href={build(o.value)} className={`chip ${current === o.value ? "chip-on" : ""}`}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}

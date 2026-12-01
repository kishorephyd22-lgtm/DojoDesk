"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home, Sun, CalendarDays, Users, House, Award, ScanLine, Filter, PenLine, Send,
  CreditCard, Receipt, ShoppingBag, LineChart, Layers, UserCog, History, Settings, Menu, X,
} from "lucide-react";

type Item = { href: string; label: string; icon: React.ElementType; soon?: boolean; adminOnly?: boolean };

const NAV: { section?: string; items: Item[] }[] = [
  { items: [{ href: "/app", label: "Home", icon: Home }] },
  {
    section: "Studio",
    items: [
      { href: "/app/today", label: "Today", icon: Sun },
      { href: "/app/schedule", label: "Schedule", icon: CalendarDays },
      { href: "/app/students", label: "Students", icon: Users },
      { href: "/app/families", label: "Families", icon: House },
      { href: "/app/ranks", label: "Ranks & progress", icon: Award },
      { href: "/kiosk", label: "Kiosk check-in", icon: ScanLine },
    ],
  },
  {
    section: "Growth",
    items: [
      { href: "#", label: "Leads & trials", icon: Filter, soon: true },
      { href: "#", label: "Waivers", icon: PenLine, soon: true },
      { href: "#", label: "Messages", icon: Send, soon: true },
    ],
  },
  {
    section: "Money",
    items: [
      { href: "#", label: "Memberships", icon: CreditCard, soon: true },
      { href: "#", label: "Payments", icon: Receipt, soon: true },
      { href: "#", label: "Shop", icon: ShoppingBag, soon: true },
    ],
  },
  {
    section: "Manage",
    items: [
      { href: "#", label: "Reports", icon: LineChart, soon: true },
      { href: "/app/programs", label: "Programs & classes", icon: Layers },
      { href: "/app/team", label: "Team", icon: UserCog, adminOnly: true },
      { href: "/app/activity", label: "Activity log", icon: History, adminOnly: true },
      { href: "/app/settings", label: "Studio settings", icon: Settings, adminOnly: true },
    ],
  },
];

export function Sidebar({ studioName, isAdmin }: { studioName: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const initials = studioName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  const nav = (
    <nav className="flex h-full flex-col overflow-y-auto px-3 pb-6">
      <div className="flex items-center gap-3 px-2 py-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand font-bold text-white">{initials}</span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{studioName}</p>
          <p className="text-xs text-white/50">DojoDesk</p>
        </div>
      </div>
      {NAV.map((group, gi) => (
        <div key={gi} className="mt-2">
          {group.section && <p className="px-3 pb-1 pt-3 text-xs font-medium text-white/40">{group.section}</p>}
          {group.items
            .filter((i) => !i.adminOnly || isAdmin)
            .map((item) => {
              const active = item.href === "/app" ? pathname === "/app" : !item.soon && pathname.startsWith(item.href);
              const Icon = item.icon;
              if (item.soon) {
                return (
                  <span key={item.label} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/35" title="Coming in a later phase">
                    <Icon size={17} strokeWidth={1.75} />
                    {item.label}
                    <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Soon</span>
                  </span>
                );
              }
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                    active ? "bg-white/10 font-medium text-white" : "text-white/75 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={17} strokeWidth={1.75} />
                  {item.label}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <button
        className="fixed left-3 top-3 z-40 grid h-10 w-10 place-items-center rounded-lg border border-line bg-white lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        <Menu size={18} />
      </button>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-sidebar lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw] bg-sidebar">
            <button className="absolute right-3 top-5 text-white/70" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}

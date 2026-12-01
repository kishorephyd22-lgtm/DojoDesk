import { LogOut } from "lucide-react";
import { requireUser, atLeast } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { Avatar } from "@/components/ui";
import { logout } from "../actions/auth";

const ROLE_LABEL = { OWNER: "Owner", ADMIN: "Admin", INSTRUCTOR: "Instructor", FRONT_DESK: "Front desk" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <Sidebar studioName={user.studio.name} isAdmin={atLeast(user.role, "ADMIN")} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-end gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="hidden text-sm leading-tight sm:block">
              <p className="font-medium">{user.name}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
          <form action={logout}>
            <button className="btn btn-sm" title="Sign out"><LogOut size={14} /> <span className="hidden sm:inline">Sign out</span></button>
          </form>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-muted sm:px-8">
          {[user.studio.classHours && `Class hours: ${user.studio.classHours}`, user.studio.address, user.studio.phone]
            .filter(Boolean)
            .join(" · ")}
        </footer>
      </div>
    </div>
  );
}

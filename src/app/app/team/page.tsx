import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { relativeTime } from "@/lib/dates";
import { removeStaff, setRole } from "@/app/actions/team";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Avatar, PageHeader } from "@/components/ui";
import { AddStaffForm } from "./AddStaffForm";

export const metadata = { title: "Team" };

const LABEL = { OWNER: "Owner", ADMIN: "Admin", INSTRUCTOR: "Instructor", FRONT_DESK: "Front desk" } as const;

export default async function TeamPage() {
  const user = await requireRole("ADMIN");
  const team = await db.user.findMany({ where: { studioId: user.studioId }, orderBy: [{ role: "asc" }, { name: "asc" }] });
  const isOwner = user.role === "OWNER";

  return (
    <>
      <PageHeader title="Team" subtitle="Everyone who signs in to your studio, and what they can do." />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-x-auto self-start">
          <table className="table min-w-[640px]">
            <thead><tr><th>Person</th><th>Access</th><th>Last sign-in</th><th></th></tr></thead>
            <tbody>
              {team.map((m) => {
                const editable = m.role !== "OWNER" && m.id !== user.id && (isOwner || m.role !== "ADMIN");
                return (
                  <tr key={m.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} />
                        <div>
                          <p className="font-medium">{m.name}{m.id === user.id && <span className="text-muted"> (you)</span>}</p>
                          <p className="text-xs text-muted">{[m.email, m.title].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      {editable ? (
                        <form action={setRole.bind(null, m.id)} className="flex gap-1">
                          <select name="role" defaultValue={m.role} className="input w-auto py-1 text-sm">
                            {isOwner && <option value="ADMIN">Admin</option>}
                            <option value="INSTRUCTOR">Instructor</option>
                            <option value="FRONT_DESK">Front desk</option>
                          </select>
                          <button className="btn btn-sm">Save</button>
                        </form>
                      ) : (
                        LABEL[m.role]
                      )}
                    </td>
                    <td className="text-muted">{m.lastSignInAt ? relativeTime(m.lastSignInAt) : "Never"}</td>
                    <td className="text-right">
                      {editable && (
                        <form action={removeStaff.bind(null, m.id)}>
                          <ConfirmButton className="btn btn-sm" message={`Remove ${m.name}? They won't be able to sign in.`}>Remove</ConfirmButton>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <AddStaffForm canAddAdmin={isOwner} />
      </div>
    </>
  );
}

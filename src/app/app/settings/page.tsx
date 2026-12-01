import { X } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { addLocation, removeLocation } from "@/app/actions/settings";
import { PageHeader } from "@/components/ui";
import { SettingsForm } from "./SettingsForm";

export const metadata = { title: "Studio settings" };

export default async function SettingsPage() {
  const user = await requireRole("ADMIN");
  const locations = await db.location.findMany({ where: { studioId: user.studioId }, orderBy: { name: "asc" } });
  const s = user.studio;
  return (
    <>
      <PageHeader title="Studio settings" />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <SettingsForm
          studio={{ name: s.name, phone: s.phone ?? "", address: s.address ?? "", classHours: s.classHours ?? "", timezone: s.timezone }}
          timezones={Intl.supportedValuesOf("timeZone")}
        />
        <section className="card self-start p-5 sm:p-6">
          <h2 className="font-semibold">Rooms</h2>
          <p className="mb-3 text-sm text-muted">Where classes happen. Shown on the schedule.</p>
          <ul className="mb-3 divide-y divide-line rounded-lg border border-line">
            {locations.map((l) => (
              <li key={l.id} className="flex items-center justify-between px-3 py-2 text-sm">
                {l.name}
                <form action={removeLocation.bind(null, l.id)}><button className="text-muted hover:text-danger" aria-label={`Remove ${l.name}`}><X size={15} /></button></form>
              </li>
            ))}
            {!locations.length && <li className="px-3 py-2 text-sm text-muted">No rooms yet.</li>}
          </ul>
          <form action={addLocation} className="flex gap-2">
            <input className="input" name="name" placeholder="Studio B" required />
            <button className="btn">Add</button>
          </form>
        </section>
      </div>
    </>
  );
}

import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { toHHMM } from "@/lib/dates";
import { deleteClass, saveClass } from "@/app/actions/programs";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageHeader } from "@/components/ui";
import { ClassForm } from "./ClassForm";

export const metadata = { title: "Class" };

export default async function ClassPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ classId?: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const { classId } = await searchParams;
  const [program, staff, locations, cls] = await Promise.all([
    db.program.findFirst({ where: { id, studioId: user.studioId } }),
    db.user.findMany({ where: { studioId: user.studioId, role: { not: "FRONT_DESK" } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.location.findMany({ where: { studioId: user.studioId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    classId ? db.classSlot.findFirst({ where: { id: classId, studioId: user.studioId, programId: id } }) : null,
  ]);
  if (!program || (classId && !cls)) notFound();

  return (
    <div className="max-w-2xl">
      <PageHeader
        title={cls ? `Edit ${cls.name}` : `Add a class to ${program.name}`}
        actions={cls && (
          <form action={deleteClass.bind(null, cls.id)}>
            <ConfirmButton className="btn-danger" message={`Delete ${cls.name} and its attendance history?`}><Trash2 size={15} /> Delete</ConfirmButton>
          </form>
        )}
      />
      <ClassForm
        action={saveClass.bind(null, program.id, cls?.id ?? null)}
        staff={staff}
        locations={locations}
        initial={{
          name: cls?.name ?? program.name,
          start: cls ? toHHMM(cls.startMinutes) : "17:00",
          durationMin: cls?.durationMin ?? 50,
          capacity: cls?.capacity ?? 20,
          weekdays: cls?.weekdays ?? [],
          instructorId: cls?.instructorId ?? "",
          locationId: cls?.locationId ?? "",
        }}
      />
    </div>
  );
}

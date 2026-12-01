import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateStudent } from "@/app/actions/students";
import { PageHeader } from "@/components/ui";
import { StudentForm } from "../../StudentForm";
import { studentFormOptions } from "../../formData";

export const metadata = { title: "Edit student" };

export default async function EditStudent({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const s = await db.student.findFirst({ where: { id, studioId: user.studioId }, include: { enrollments: true } });
  if (!s) notFound();
  const opts = await studentFormOptions(user.studioId);
  return (
    <div className="max-w-3xl">
      <PageHeader title={`Edit ${s.firstName} ${s.lastName}`} />
      <StudentForm
        action={updateStudent.bind(null, s.id)}
        {...opts}
        cancelHref={`/app/students/${s.id}`}
        submitLabel="Save changes"
        initial={{
          firstName: s.firstName,
          lastName: s.lastName,
          birthDate: s.birthDate?.toISOString().slice(0, 10),
          email: s.email ?? undefined,
          phone: s.phone ?? undefined,
          notes: s.notes ?? undefined,
          status: s.status,
          rankId: s.rankId ?? undefined,
          familyId: s.familyId ?? undefined,
          programIds: s.enrollments.map((e) => e.programId),
        }}
      />
    </div>
  );
}

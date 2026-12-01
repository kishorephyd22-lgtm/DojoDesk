import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteProgram, saveProgram } from "@/app/actions/programs";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageHeader } from "@/components/ui";
import { ProgramForm } from "../ProgramForm";

export const metadata = { title: "Edit program" };

export default async function EditProgram({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const p = await db.program.findFirst({ where: { id, studioId: user.studioId }, include: { ranks: { orderBy: { order: "asc" } } } });
  if (!p) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader
        title={`Edit ${p.name}`}
        actions={
          <form action={deleteProgram.bind(null, p.id)}>
            <ConfirmButton className="btn-danger" message={`Delete ${p.name}, its classes and attendance? Students stay but lose this enrollment.`}>
              <Trash2 size={15} /> Delete
            </ConfirmButton>
          </form>
        }
      />
      <ProgramForm
        action={saveProgram.bind(null, p.id)}
        initial={{
          name: p.name, description: p.description ?? "", color: p.color, minAge: p.minAge, maxAge: p.maxAge,
          ranks: p.ranks.map((r) => ({ id: r.id, name: r.name, color: r.color, classesRequired: r.classesRequired })),
        }}
      />
    </div>
  );
}

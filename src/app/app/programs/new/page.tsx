import { requireRole } from "@/lib/auth";
import { saveProgram } from "@/app/actions/programs";
import { PageHeader } from "@/components/ui";
import { ProgramForm } from "../ProgramForm";

export const metadata = { title: "New program" };

export default async function NewProgram() {
  await requireRole("ADMIN");
  return (
    <div className="max-w-3xl">
      <PageHeader title="New program" />
      <ProgramForm action={saveProgram.bind(null, null)} />
    </div>
  );
}

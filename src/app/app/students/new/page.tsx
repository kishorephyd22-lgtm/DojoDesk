import { requireUser } from "@/lib/auth";
import { createStudent } from "@/app/actions/students";
import { PageHeader } from "@/components/ui";
import { StudentForm } from "../StudentForm";
import { studentFormOptions } from "../formData";

export const metadata = { title: "Add student" };

export default async function NewStudent({ searchParams }: { searchParams: Promise<{ family?: string }> }) {
  const user = await requireUser();
  const { family } = await searchParams;
  const opts = await studentFormOptions(user.studioId);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Add student" subtitle="They'll get a 4-digit code for the check-in kiosk." />
      <StudentForm action={createStudent} {...opts} initial={{ familyId: family }} cancelHref="/app/students" submitLabel="Add student" />
    </div>
  );
}

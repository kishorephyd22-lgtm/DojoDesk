import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Create your studio" };

export default function SignupPage() {
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Set up your studio</h1>
      <p className="text-muted mt-1 mb-6">It takes a minute. You can add classes and students right after.</p>
      <SignupForm />
      <p className="text-sm text-center mt-6 text-muted">
        Already have an account? <Link href="/login" className="link font-semibold">Sign in</Link>
      </p>
    </AuthShell>
  );
}

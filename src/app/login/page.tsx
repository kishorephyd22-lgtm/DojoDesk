import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Welcome back</h1>
      <p className="text-muted mt-1 mb-6">Sign in to your studio.</p>
      <LoginForm next={next} />
      <p className="text-sm text-center mt-6 text-muted">
        New studio? <Link href="/signup" className="link font-semibold">Create an account</Link>
      </p>
      {process.env.NEXT_PUBLIC_SHOW_DEMO === "1" && (
        <div className="mt-8 rounded-xl border border-line bg-surface p-4 text-sm">
          <p className="font-semibold text-ink mb-1">Demo logins</p>
          <p className="text-muted">owner@demo.dojodesk.app · frontdesk@demo.dojodesk.app</p>
          <p className="text-muted">Password: <code className="font-mono">demo12345</code></p>
        </div>
      )}
    </AuthShell>
  );
}

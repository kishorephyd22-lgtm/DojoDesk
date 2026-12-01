import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-medium text-brand">404</p>
        <h1 className="mt-2 text-2xl font-bold">We couldn&apos;t find that page</h1>
        <Link href="/app" className="btn-primary mt-6">Back to home</Link>
      </div>
    </div>
  );
}

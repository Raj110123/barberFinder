import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { createClient } from "@/lib/supabase/server";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; reason?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  const { error, reason } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <div className="card rise p-8">
      <span className="barber-pole mb-6 block h-1.5 w-16 rounded-full ring-1 ring-line" aria-hidden />
      <h1 className="text-4xl font-bold tracking-tight">Barber login</h1>
      <p className="mt-2 text-muted">Show your work and get found by people looking for your cuts.</p>
      {error === "link" && (
        <p className="mt-4 text-sm text-red-600">
          That sign-in link didn&apos;t work. It may have expired or been opened in a different browser. Try again.
          {reason && <span className="mt-1 block text-muted">Details: {reason}</span>}
        </p>
      )}
      <div className="mt-6">
        <LoginForm />
      </div>
      </div>
    </main>
  );
}

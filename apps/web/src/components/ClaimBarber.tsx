"use client";

// Shown to a logged-in user who isn't linked to a barber profile yet.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ClaimBarber() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: "claim_barber_profile" | "create_barber_profile", args: Record<string, string>) {
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc(fn, args);
    setBusy(false);
    if (error) setError(error.message);
    else router.refresh();
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("claim_barber_profile", { p_code: code });
        }}
        className="card space-y-4 p-6"
      >
        <h2 className="font-display text-xl">Already listed? Claim your profile</h2>
        <p className="text-sm text-muted">Enter the claim code we gave you.</p>
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. IMRAN-4821"
          className="field uppercase"
        />
        <button disabled={busy} className="btn-primary">
          Claim profile
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("create_barber_profile", { p_name: name });
        }}
        className="card space-y-4 p-6"
      >
        <h2 className="font-display text-xl">New here? Create a profile</h2>
        <p className="text-sm text-muted">We&apos;ll link you to your shop after a quick check.</p>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="field"
        />
        <button disabled={busy} className="btn-ghost">
          Create profile
        </button>
      </form>

      {error && <p className="text-sm text-red-400 md:col-span-2">{error}</p>}
    </div>
  );
}

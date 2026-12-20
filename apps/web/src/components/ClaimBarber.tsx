"use client";

// Shown to a logged-in user who isn't linked to a barber profile yet.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { claimProfile, createProfile } from "@/app/dashboard/actions";
import { errorMessage, withTimeout } from "@/lib/withTimeout";

export function ClaimBarber() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<{ error: string | null }>) {
    setBusy(true);
    setError(null);
    try {
      const { error } = await withTimeout(action());
      if (error) setError(error);
      else router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => claimProfile(code));
        }}
        className="card space-y-4 p-6"
      >
        <h2 className="text-xl font-bold">Already listed? Claim your profile</h2>
        <p className="text-sm text-muted">Enter the claim code we gave you.</p>
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. IMRAN-4821"
          className="field uppercase"
        />
        <button disabled={busy} className="btn-primary">
          {busy ? "Claiming…" : "Claim profile"}
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createProfile(name));
        }}
        className="card space-y-4 p-6"
      >
        <h2 className="text-xl font-bold">New here? Create a profile</h2>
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

      {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
    </div>
  );
}

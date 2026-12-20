"use client";

// Barbers edit their own name, bio and Instagram (the only columns they're allowed to update).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateProfile } from "@/app/dashboard/actions";
import { errorMessage, withTimeout } from "@/lib/withTimeout";

interface Props {
  barber: { id: string; name: string; bio: string | null; instagram_handle: string | null };
}

export function BarberProfileForm({ barber }: Props) {
  const router = useRouter();
  const [name, setName] = useState(barber.name);
  const [bio, setBio] = useState(barber.bio ?? "");
  const [instagram, setInstagram] = useState(barber.instagram_handle ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await withTimeout(
        updateProfile(barber.id, {
          name: name.trim(),
          bio: bio.trim() || null,
          instagram_handle: instagram.trim().replace(/^@/, "") || null,
        }),
      );
      setMessage(error ?? "Saved");
      if (!error) router.refresh();
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field mt-1"
          />
        </label>
        <label className="text-sm">
          Instagram
          <input
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="yourhandle"
            className="field mt-1"
          />
        </label>
      </div>
      <label className="block text-sm">
        Bio
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={2}
          placeholder="What cuts are you best at?"
          className="field mt-1"
        />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn-primary text-sm">
          Save profile
        </button>
        {message && <span className="text-sm text-muted">{message}</span>}
      </div>
    </form>
  );
}

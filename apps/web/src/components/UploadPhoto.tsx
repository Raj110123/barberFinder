"use client";

// Barber uploads a finished cut. Order: photo row (with location) -> file -> style tags.
// The database decides location_verified; the customer still has to confirm before it's public.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HAIR_TYPES } from "@/lib/constants";
import { capitalize } from "@/lib/format";
import { PHOTO_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 10 * 1024 * 1024;

interface Props {
  barberId: string;
  styles: { id: string; name: string }[];
  hasShop: boolean;
}

function getLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}

export function UploadPhoto({ barberId, styles, hasShop }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [styleIds, setStyleIds] = useState<string[]>([]);
  const [hairType, setHairType] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0); // to clear the file input

  function toggleStyle(id: string) {
    setStyleIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) return setError("Choose a photo first.");
    const ext = EXTENSIONS[file.type];
    if (!ext) return setError("Use a JPEG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setError("That image is over 10 MB.");
    if (styleIds.length === 0) return setError("Tag at least one style.");

    setBusy(true);
    const supabase = createClient();

    setStatus("Getting your location…");
    const loc = await getLocation();

    const id = crypto.randomUUID();
    const path = `${barberId}/${id}.${ext}`;

    setStatus("Saving…");
    const { error: rowError } = await supabase.from("photos").insert({
      id,
      barber_id: barberId,
      image_path: path,
      hair_type: hairType || null,
      taken_location: loc ? `SRID=4326;POINT(${loc.lng} ${loc.lat})` : null,
    });
    if (rowError) {
      setBusy(false);
      setStatus(null);
      return setError(rowError.message);
    }

    setStatus("Uploading…");
    const { error: uploadError } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, file, { contentType: file.type });
    if (uploadError) {
      await supabase.from("photos").delete().eq("id", id);
      setBusy(false);
      setStatus(null);
      return setError(`Upload failed: ${uploadError.message}`);
    }

    const { error: tagError } = await supabase
      .from("photo_styles")
      .insert(styleIds.map((style_id) => ({ photo_id: id, style_id })));
    if (tagError) {
      await supabase.storage.from(PHOTO_BUCKET).remove([path]);
      await supabase.from("photos").delete().eq("id", id);
      setBusy(false);
      setStatus(null);
      return setError(`Couldn't save the style tags: ${tagError.message}`);
    }

    setBusy(false);
    setFile(null);
    setStyleIds([]);
    setHairType("");
    setInputKey((k) => k + 1);
    setStatus(loc ? "Uploaded." : "Uploaded, but without your location, so it can't be verified as taken at your shop.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {!hasShop && (
        <p className="rounded-xl border border-warn/40 bg-warn/10 p-3 text-sm text-bone">
          You&apos;re not linked to a shop yet, so photos can&apos;t be location-verified. You can still upload them.
        </p>
      )}

      <input
        key={inputKey}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="block text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-char file:px-4 file:py-2 file:text-bone hover:file:bg-line"
      />

      <div>
        <div className="eyebrow">Styles in this photo</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {styles.map((s) => {
            const on = styleIds.includes(s.id);
            return (
              <button
                type="button"
                key={s.id}
                onClick={() => toggleStyle(s.id)}
                className={`chip ${on ? "chip-active" : ""}`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block text-sm">
        Customer&apos;s hair type
        <select
          value={hairType}
          onChange={(e) => setHairType(e.target.value)}
          className="field mt-1 block w-auto"
        >
          <option value="">Not sure</option>
          {HAIR_TYPES.map((h) => (
            <option key={h} value={h}>
              {capitalize(h)}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn-primary">
          {busy ? "Working…" : "Upload photo"}
        </button>
        {status && <span className="text-sm text-muted">{status}</span>}
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </form>
  );
}

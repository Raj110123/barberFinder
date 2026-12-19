"use client";

// Search form: style + hair type + location. Submits as a plain GET to /search,
// so results pages are shareable links.
import { useState } from "react";
import { DEFAULT_LOCATION, HAIR_TYPES } from "@/lib/constants";
import { capitalize } from "@/lib/format";
import type { Style } from "@/types";

interface Props {
  styles: Pick<Style, "slug" | "name">[];
  initial?: { style?: string; hair?: string; lat?: number; lng?: number };
}

export function SearchForm({ styles, initial }: Props) {
  const hasInitialLocation = initial?.lat !== undefined && initial?.lng !== undefined;
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    hasInitialLocation ? { lat: initial!.lat!, lng: initial!.lng! } : null,
  );
  const [status, setStatus] = useState<string | null>(null);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setStatus("Your browser can't share location.");
      return;
    }
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus(null);
      },
      () => setStatus(`Couldn't get your location. Using ${DEFAULT_LOCATION.label}.`),
      { timeout: 10000 },
    );
  }

  return (
    <form action="/search" className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-[1.6fr_1fr_auto]">
        <label className="sr-only" htmlFor="style">
          Haircut
        </label>
        <select id="style" name="style" required defaultValue={initial?.style ?? ""} className="field">
          <option value="" disabled>
            Choose a haircut…
          </option>
          {styles.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="hair">
          Hair type
        </label>
        <select id="hair" name="hair" defaultValue={initial?.hair ?? ""} className="field">
          <option value="">Any hair type</option>
          {HAIR_TYPES.map((h) => (
            <option key={h} value={h}>
              {capitalize(h)} hair
            </option>
          ))}
        </select>
        <button className="btn-primary px-7">Find barbers</button>
      </div>

      {coords && (
        <>
          <input type="hidden" name="lat" value={coords.lat.toFixed(5)} />
          <input type="hidden" name="lng" value={coords.lng.toFixed(5)} />
        </>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden />
          Near {coords ? "your location" : DEFAULT_LOCATION.label}
        </span>
        <button type="button" onClick={useMyLocation} className="font-medium text-bone underline decoration-brass/60 underline-offset-4 hover:decoration-brass">
          Use my location
        </button>
        {status && <span>{status}</span>}
      </div>
    </form>
  );
}

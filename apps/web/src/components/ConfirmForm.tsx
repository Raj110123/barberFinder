"use client";

// Customer's one screen: hair type, stars, optional comment, "Yes, that's my cut".
import { useState } from "react";
import { confirmByLink } from "@/app/confirm/actions";
import { HAIR_TYPES } from "@/lib/constants";
import { capitalize } from "@/lib/format";
import { errorMessage, withTimeout } from "@/lib/withTimeout";

// Ask the phone for its location once. Resolves to null if refused or slow.
function currentPosition(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

export function ConfirmForm({ token, barberName }: { token: string; barberName: string }) {
  const [hair, setHair] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"verified" | "confirmed" | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError("Tap the stars to rate your cut");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const pos = await currentPosition();
      const { error, result } = await withTimeout(
        confirmByLink({ token, hairType: hair, rating, comment, lat: pos?.lat ?? null, lng: pos?.lng ?? null }),
      );
      if (error) setError(error);
      else setDone(result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ok text-2xl text-white">✓</div>
        <h2 className="mt-4 text-2xl font-bold">Thanks!</h2>
        <p className="mt-2 text-muted">
          {done === "verified"
            ? `Your cut is now a verified photo on ${barberName}'s profile. It helps others find a barber who can do their hair.`
            : `Your confirmation is saved. ${barberName}'s photo counts as verified only when confirmed together at the cut, so it won't show publicly.`}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-6 p-6">
      <div>
        <h2 className="text-lg font-bold">How was your cut?</h2>
        <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              className={`h-12 w-12 rounded-xl border text-2xl transition ${
                n <= rating ? "border-accent bg-accent-soft text-accent" : "border-line text-line hover:border-fg"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold">Your hair type</h2>
        <p className="text-sm text-muted">Helps people with hair like yours find this barber.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {HAIR_TYPES.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHair(hair === h ? null : h)}
              className={hair === h ? "chip chip-active" : "chip"}
              aria-pressed={hair === h}
            >
              {capitalize(h)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="comment" className="text-lg font-bold">
          Anything to add? <span className="text-sm font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="comment"
          rows={2}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="e.g. Clean blend, took his time"
          className="field mt-2 w-full px-3 py-2"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <button disabled={busy} className="btn-primary w-full py-4 text-lg disabled:opacity-50">
          {busy ? "Saving…" : "Yes, that's my cut"}
        </button>
        <p className="mt-3 text-center text-xs text-muted">
          Your phone may ask for your location once. It only checks you&apos;re with your barber; we don&apos;t save it.
        </p>
        <p className="mt-1 text-center text-xs text-muted">Not you? Just close this page.</p>
      </div>
    </form>
  );
}

"use client";

// Header location box: use the device location (remembered in a cookie) or go back to the default city.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const COOKIE = "bf_loc";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function LocationPicker({ label, isDefault, defaultLabel }: { label: string; isDefault: boolean; defaultLabel: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function useCurrent() {
    if (!navigator.geolocation) return setStatus("Your browser can't share location.");
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const value = `${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)},Your location`;
        document.cookie = `${COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${MAX_AGE}; samesite=lax`;
        setStatus(null);
        setOpen(false);
        router.refresh();
      },
      () => setStatus("Location permission was denied."),
      { timeout: 10000 },
    );
  }

  function useDefault() {
    document.cookie = `${COOKIE}=; path=/; max-age=0; samesite=lax`;
    setOpen(false);
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-12 w-full items-center gap-2.5 rounded-xl border border-line bg-white px-4 text-left hover:border-fg md:w-72"
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden>
          <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
        <span className="flex-1 truncate text-[0.95rem]">{label}</span>
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-14 z-40 w-72 rounded-xl border border-line bg-white p-2 shadow-xl">
          <button type="button" onClick={useCurrent} className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-accent hover:bg-accent-soft">
            ◎ Use my current location
          </button>
          <button
            type="button"
            onClick={useDefault}
            className={`w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-subtle ${isDefault ? "font-semibold" : ""}`}
          >
            {defaultLabel} {isDefault && "✓"}
          </button>
          {status && <p className="px-3 pb-2 pt-1 text-xs text-muted">{status}</p>}
        </div>
      )}
    </div>
  );
}

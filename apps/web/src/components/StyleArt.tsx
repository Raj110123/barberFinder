// Placeholder artwork for photos without an image file (sample data): soft tint per style + scissors mark.

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function ScissorsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" className={className} aria-hidden>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
    </svg>
  );
}

export function StyleArt({ label, sub, seed, compact = false }: { label: string; sub?: string; seed?: string; compact?: boolean }) {
  const h = hash(seed ?? label) % 360;
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center"
      style={{ background: `linear-gradient(145deg, hsl(${h} 70% 95%), hsl(${(h + 30) % 360} 45% 86%))` }}
    >
      <ScissorsIcon className={`text-fg/35 ${compact ? "h-6 w-6" : "mb-2 h-9 w-9"}`} />
      {!compact && (
        <>
          <span className="text-base font-semibold leading-tight text-fg/80">{label}</span>
          {sub && <span className="mt-1 text-[0.68rem] uppercase tracking-[0.18em] text-fg/50">{sub}</span>}
        </>
      )}
    </div>
  );
}

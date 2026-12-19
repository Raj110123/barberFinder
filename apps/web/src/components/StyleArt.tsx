// Placeholder artwork for photos without an image file (sample data).
// Each style gets its own colour, so grids look designed rather than empty.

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
      style={{
        background: `radial-gradient(130% 95% at 15% 0%, hsl(${h} 34% 27%), hsl(${(h + 35) % 360} 28% 11%) 72%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{ backgroundImage: "repeating-linear-gradient(45deg, #fff 0 1px, transparent 1px 10px)" }}
      />
      <ScissorsIcon className={`relative text-brass/80 ${compact ? "h-5 w-5" : "mb-2 h-8 w-8"}`} />
      {!compact && (
        <>
          <span className="relative font-display text-lg leading-tight text-bone">{label}</span>
          {sub && <span className="relative mt-1 text-[0.68rem] uppercase tracking-[0.2em] text-bone/60">{sub}</span>}
        </>
      )}
    </div>
  );
}

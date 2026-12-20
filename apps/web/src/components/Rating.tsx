// Ratings: a violet star badge with "4.8 (5 reviews)", plus small partial stars for photo tiles.

export function StarBadge({ className = "h-[1.15rem] w-[1.15rem]" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent text-white ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="currentColor">
        <path d="m12 2.8 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 2.8Z" />
      </svg>
    </span>
  );
}

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className={`relative inline-block whitespace-nowrap leading-none tracking-[0.08em] ${className}`} aria-label={`${value.toFixed(1)} out of 5`}>
      <span className="text-line">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-accent" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

export function Rating({ value, count }: { value: number | null; count: number }) {
  if (value === null || count === 0) {
    return <span className="text-sm text-muted">No reviews yet</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.95rem] text-muted">
      <StarBadge />
      <span className="underline decoration-dotted decoration-1 underline-offset-[5px]">
        {Number(value).toFixed(2).replace(/0$/, "")} ({count} {count === 1 ? "review" : "reviews"})
      </span>
    </span>
  );
}

// Stars that fill partially (4.5 shows four and a half), plus the number and review count.

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className={`relative inline-block whitespace-nowrap leading-none tracking-[0.1em] ${className}`} aria-label={`${value.toFixed(1)} out of 5`}>
      <span className="text-line">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-brass" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

export function Rating({ value, count }: { value: number | null; count: number }) {
  if (value === null || count === 0) {
    return <span className="text-sm text-muted">No reviews yet</span>;
  }
  const v = Number(value);
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <Stars value={v} />
      <span className="font-semibold text-bone">{v.toFixed(1)}</span>
      <span className="text-muted">
        · {count} {count === 1 ? "review" : "reviews"}
      </span>
    </span>
  );
}

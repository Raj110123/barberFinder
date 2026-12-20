// "Our promise" card (barber profile sidebar).

export function PromiseCard() {
  return (
    <div className="card flex items-start justify-between gap-4 p-6">
      <div>
        <h3 className="text-xl font-bold tracking-tight">Our promise</h3>
        <ul className="mt-4 space-y-3 text-[0.95rem]">
          {["Verified photos only", "Ratings per haircut", "Portfolio follows the barber"].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div
        className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-center text-[0.55rem] font-bold uppercase leading-tight tracking-[0.15em] text-fg/80"
        style={{ background: "conic-gradient(from 200deg, #e6defc, #d4f1e4, #fbe3d6, #e6defc)" }}
      >
        <span className="flex h-14 w-14 flex-col items-center justify-center rounded-full bg-white/80">
          <span className="text-base text-ok">✓</span>
          Verified
        </span>
      </div>
    </div>
  );
}

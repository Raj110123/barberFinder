"use client";

// Header search box: free text, matched to a style on the search page.
// Hidden on the home page, which has its own big search box.
import { usePathname } from "next/navigation";

export function HeaderSearch() {
  if (usePathname() === "/") return null;
  return (
    <div className="order-4 flex w-full md:order-none md:flex-1">
      <form action="/search" className="relative flex-1">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          name="q"
          placeholder="Search a haircut, e.g. low taper"
          aria-label="Search a haircut"
          className="h-12 w-full rounded-xl border border-line bg-white pl-12 pr-4 text-[0.95rem] placeholder:text-[#9a9a9a] hover:border-fg focus:border-fg focus:outline-none"
        />
      </form>
    </div>
  );
}

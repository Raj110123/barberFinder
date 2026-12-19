import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: `${BRAND.name}: find a barber by haircut`,
  description: "Search by haircut and find barbers near you with verified photos of their work.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-ink/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
            <Link href="/" className="group flex items-center gap-2.5">
              <span className="barber-pole h-7 w-2.5 rounded-full ring-1 ring-bone/20" aria-hidden />
              <span className="font-display text-xl tracking-tight">
                {BRAND.first}
                <span className="text-brass">{BRAND.second}</span>
              </span>
            </Link>
            <nav className="flex items-center gap-2 text-sm">
              <Link href="/search?style=low-taper" className="hidden rounded-lg px-3 py-2 text-muted hover:text-bone sm:block">
                Explore
              </Link>
              <Link href="/dashboard" className="btn-ghost px-4 py-2 text-sm">
                For barbers
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-line/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>
              <span className="font-display text-bone">{BRAND.name}</span> · Verified haircut portfolios
            </span>
            <span>Every photo: taken at the shop, confirmed by the customer.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

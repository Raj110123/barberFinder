import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import Link from "next/link";
import { HeaderSearch } from "@/components/HeaderSearch";
import { LocationPicker } from "@/components/LocationPicker";
import { BRAND } from "@/lib/brand";
import { DEFAULT_LOCATION } from "@/lib/constants";
import { getOrigin } from "@/lib/location";
import "./globals.css";

const dm = DM_Sans({ subsets: ["latin"], variable: "--font-dm", display: "swap" });

export const metadata: Metadata = {
  title: `${BRAND.name}: find a barber by haircut`,
  description: "Search by haircut and find barbers near you with verified photos of their work.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const origin = await getOrigin();

  return (
    <html lang="en" className={dm.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <header className="relative z-30 border-b border-line bg-white/95 backdrop-blur md:sticky md:top-0">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3.5 md:flex-nowrap">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fg">
                <span className="barber-pole h-6 w-2 rounded-full" aria-hidden />
              </span>
              <span className="text-[1.35rem] font-bold leading-[1.05] tracking-tight">
                {BRAND.first}
                <br />
                {BRAND.second}
              </span>
            </Link>
            <div className="order-3 w-full md:order-none md:w-auto">
              <LocationPicker label={origin.label} isDefault={origin.isDefault} defaultLabel={DEFAULT_LOCATION.label} />
            </div>
            <HeaderSearch />
            <Link href="/dashboard" className="btn-ghost ml-auto shrink-0 px-4 py-2.5 text-sm">
              For barbers
            </Link>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-line bg-subtle">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>
              <span className="font-semibold text-fg">{BRAND.name}</span> · Verified haircut portfolios
            </span>
            <span>Every photo: taken at the shop, confirmed by the customer.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

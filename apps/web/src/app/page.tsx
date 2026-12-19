// Home: hero search, live stats, how it works, what "verified" means, barber call-to-action.
import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { ScissorsIcon } from "@/components/StyleArt";
import { DEFAULT_LOCATION } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

const POPULAR = ["low-taper", "skin-fade", "textured-crop", "mid-fade", "buzz-cut", "beard-trim", "mullet"];

export default async function HomePage() {
  const supabase = await createClient();
  const [{ data: styles }, { count: barberCount }, { count: photoCount }] = await Promise.all([
    supabase.from("styles").select("slug, name").order("name"),
    supabase.from("barbers").select("*", { count: "exact", head: true }),
    supabase.from("photos").select("*", { count: "exact", head: true }), // visitors only see verified photos
  ]);
  const popular = POPULAR.map((slug) => styles?.find((s) => s.slug === slug)).filter(Boolean) as { slug: string; name: string }[];

  const stats = [
    { value: barberCount ?? 0, label: "barbers listed" },
    { value: photoCount ?? 0, label: "verified cuts" },
    { value: styles?.length ?? 0, label: "styles to search" },
  ];

  return (
    <main>
      {/* ── Hero ───────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 12% 0%, rgb(201 162 91 / 0.16), transparent 70%), radial-gradient(45% 45% at 95% 20%, rgb(179 54 45 / 0.12), transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-16 md:pt-24">
          <div className="rise max-w-3xl">
            <span className="eyebrow inline-flex items-center gap-2 rounded-full border border-brass/30 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-brass" /> {DEFAULT_LOCATION.label.split(", ").pop()} · Early access
            </span>
            <h1 className="mt-6 font-display text-5xl leading-[1.04] tracking-tight md:text-7xl">
              Find the barber who&apos;s <em className="text-brass">already nailed</em> your cut.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Search by haircut, not by salon. Every photo is taken at the shop and confirmed by the customer, so you see
              what a barber actually does before you sit in the chair.
            </p>
          </div>

          <div className="rise card mt-10 max-w-4xl p-4 shadow-2xl shadow-black/40 md:p-5" style={{ animationDelay: "80ms" }}>
            <SearchForm styles={styles ?? []} />
          </div>

          <div className="rise mt-6 flex flex-wrap items-center gap-2" style={{ animationDelay: "160ms" }}>
            <span className="mr-1 text-sm text-muted">Popular:</span>
            {popular.map((s) => (
              <Link key={s.slug} href={`/search?style=${s.slug}`} className="chip">
                {s.name}
              </Link>
            ))}
          </div>

          <dl className="rise mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-line pt-8" style={{ animationDelay: "240ms" }}>
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-sm text-muted">{s.label}</dt>
                <dd className="font-display text-4xl text-bone md:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────── */}
      <section className="border-t border-line/70 bg-coal/40">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 max-w-xl font-display text-4xl tracking-tight">No more haircut roulette.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { n: "01", t: "Pick your cut", d: "Low taper, skin fade, textured crop… plus your hair type, because a fade on curly hair isn't a fade on straight hair." },
              { n: "02", t: "Compare real work", d: "Barbers near you, ranked by how well they do that exact style, with their verified photos side by side." },
              { n: "03", t: "Walk in confident", d: "Get directions to the shop the barber is at today. If they move, their portfolio moves with them." },
            ].map((s) => (
              <div key={s.n} className="card p-6">
                <span className="font-display text-3xl text-brass">{s.n}</span>
                <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── What "verified" means ──────────────────────── */}
      <section className="border-t border-line/70">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <p className="eyebrow">Trust, built in</p>
            <h2 className="mt-3 font-display text-4xl tracking-tight">
              What <span className="text-ok">✓ Verified</span> means.
            </h2>
            <p className="mt-4 text-muted">
              Anyone can post a nice photo. A verified photo had to pass two checks we don&apos;t let anyone skip, not
              even the barber.
            </p>
          </div>
          <ul className="space-y-3">
            {[
              { icon: "📍", t: "Taken at the shop", d: "The photo's location is checked against the barber's shop. Not an old Instagram pic." },
              { icon: "✓", t: "Confirmed by the customer", d: "The person in the chair confirms it's their cut. No stolen or staged photos." },
              { icon: "★", t: "Rated per style", d: "A barber great at fades isn't automatically great at scissor work. Ratings are per haircut." },
            ].map((s) => (
              <li key={s.t} className="card flex gap-4 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-char text-brass ring-1 ring-line">{s.icon}</span>
                <div>
                  <div className="font-semibold">{s.t}</div>
                  <div className="text-sm text-muted">{s.d}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── For barbers ────────────────────────────────── */}
      <section className="border-t border-line/70">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="card relative overflow-hidden p-8 md:p-12">
            <div className="barber-pole absolute inset-y-0 right-0 w-2 opacity-80" aria-hidden />
            <ScissorsIcon className="h-10 w-10 text-brass" />
            <h2 className="mt-5 max-w-2xl font-display text-4xl tracking-tight">
              Barbers: your portfolio should follow <em className="text-brass">you</em>, not the salon.
            </h2>
            <p className="mt-4 max-w-xl text-muted">
              Build a verified portfolio of your best cuts. Change shops and keep every photo and every review.
            </p>
            <Link href="/login" className="btn-primary mt-8">
              Claim your profile →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

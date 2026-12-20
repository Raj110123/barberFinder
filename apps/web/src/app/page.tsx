// Home: one centred column (same structure as /search).
// Hero search → browse by style → trust strip → top barbers per popular style → barber banner.
import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { ScissorsIcon } from "@/components/StyleArt";
import { StyleTile } from "@/components/StyleTile";
import { DEFAULT_RADIUS_KM } from "@/lib/constants";
import { getOrigin } from "@/lib/location";
import { getPhotoUrls } from "@/lib/photos";
import { latestPhotos, searchBarbers } from "@/lib/search";
import { CATEGORIES, styleImage } from "@/lib/styles";
import { createClient } from "@/lib/supabase/server";

const ROW_STYLES = ["low-taper", "skin-fade", "mid-fade", "textured-crop", "buzz-cut", "crew-cut", "french-crop", "pompadour", "quiff", "mullet", "beard-trim", "line-up"];
const FEATURED = ["low-taper", "skin-fade", "textured-crop"];
const PER_SECTION = 2;

export default async function HomePage() {
  const supabase = await createClient();
  const origin = await getOrigin();
  const { data: styleRows } = await supabase.from("styles").select("id, slug, name").order("name");
  const styles = (styleRows ?? []) as { id: string; slug: string; name: string }[];
  const bySlug = new Map(styles.map((s) => [s.slug, s]));

  const sections = await Promise.all(
    FEATURED.map(async (slug) => {
      const style = bySlug.get(slug);
      if (!style) return null;
      const { results } = await searchBarbers(supabase, { styleSlug: slug, lat: origin.lat, lng: origin.lng, radiusKm: DEFAULT_RADIUS_KM });
      const top = results.slice(0, PER_SECTION);
      const thumbs = await latestPhotos(supabase, { barberIds: top.map((r) => r.barberId), styleId: style.id, perBarber: 4 });
      return { style, top, total: results.length, thumbs };
    }),
  );
  const urls = await getPhotoUrls(
    supabase,
    sections.flatMap((s) => (s ? [...s.thumbs.values()].flat().map((p) => p.image_path) : [])),
  );

  return (
    <main className="mx-auto max-w-5xl px-5">
      {/* ── Hero ───────────────────────────────────── */}
      <section className="pb-10 pt-12 md:pt-16">
        <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
          Find a barber who&apos;s already nailed your cut.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Search by haircut, not by salon. See each barber&apos;s verified work before you sit in the chair.
        </p>

        <form action="/search" className="relative mt-8">
          <input
            name="q"
            placeholder="Which haircut do you want? e.g. low taper"
            aria-label="Search a haircut"
            className="h-16 w-full rounded-xl border-2 border-line bg-white pl-6 pr-36 text-lg placeholder:text-[#9a9a9a] focus:border-fg focus:outline-none"
          />
          <button className="btn-primary absolute right-2 top-2 h-12 px-6">Search</button>
        </form>
        <p className="mt-3 text-sm text-muted">
          📍 Showing barbers near <span className="font-medium text-fg">{origin.label}</span>. Change it from the location box at the top.
        </p>
      </section>

      {/* ── Browse by style ────────────────────────── */}
      <section className="border-t border-line py-10">
        <h2 className="text-2xl font-bold tracking-tight">Browse by style</h2>
        <nav className="mt-5 flex flex-wrap gap-3" aria-label="Style categories">
          {CATEGORIES.map((c) => (
            <Link key={c.key} href={`/search?cat=${c.key}`} className="pill">
              {c.label}
            </Link>
          ))}
        </nav>
        <div className="-mx-5 mt-7 flex gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:thin]">
          {ROW_STYLES.map((slug) => {
            const s = bySlug.get(slug);
            return s ? (
              <div key={slug} className="w-24 shrink-0">
                <StyleTile name={s.name} href={`/search?style=${slug}`} image={styleImage(slug)} />
              </div>
            ) : null;
          })}
        </div>
      </section>

      {/* ── Trust strip ────────────────────────────── */}
      <section className="grid gap-3 rounded-2xl bg-subtle p-5 sm:grid-cols-3">
        {[
          { t: "Verified photos only", d: "Taken at the shop, confirmed by the customer" },
          { t: "Ratings per haircut", d: "Great at fades ≠ great at scissor cuts" },
          { t: "Portfolio follows the barber", d: "Change shops, keep every review" },
        ].map((x) => (
          <div key={x.t} className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ok text-xs font-bold text-white">✓</span>
            <div>
              <div className="font-semibold">{x.t}</div>
              <div className="text-sm text-muted">{x.d}</div>
            </div>
          </div>
        ))}
      </section>

      {/* ── Top barbers ────────────────────────────── */}
      <section className="py-12">
        <h2 className="text-3xl font-bold tracking-tight">Top barbers near you</h2>
        {sections.map((sec) =>
          sec ? (
            <div key={sec.style.slug} className="mt-10">
              <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                <h3 className="text-xl font-bold">{sec.style.name}</h3>
                {sec.total > 0 && (
                  <Link href={`/search?style=${sec.style.slug}`} className="text-sm font-semibold text-accent hover:underline">
                    See all {sec.total} →
                  </Link>
                )}
              </div>
              {sec.top.length === 0 ? (
                <p className="py-6 text-muted">No verified {sec.style.name.toLowerCase()} work nearby yet.</p>
              ) : (
                <div className="divide-y divide-line">
                  {sec.top.map((r) => {
                    const [first, ...rest] = sec.thumbs.get(r.barberId) ?? [];
                    return (
                      <ListingCard
                        key={r.barberId}
                        result={r}
                        style={sec.style}
                        thumbUrl={first ? urls.get(first.image_path) : undefined}
                        thumbSeed={sec.style.name + r.barberName}
                        extraThumbs={rest.map((p, i) => ({ url: urls.get(p.image_path), seed: sec.style.name + r.barberName + i }))}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          ) : null,
        )}
      </section>

      {/* ── Barber banner ──────────────────────────── */}
      <section className="mb-16 flex flex-col items-start gap-6 rounded-2xl bg-fg p-8 text-white md:flex-row md:items-center md:justify-between md:p-10">
        <div className="flex items-start gap-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
            <ScissorsIcon className="h-7 w-7" />
          </span>
          <div>
            <h2 className="text-2xl font-bold">Are you a barber?</h2>
            <p className="mt-1 text-white/70">Build a verified portfolio that moves with you, not the salon.</p>
          </div>
        </div>
        <Link href="/login" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-6 py-3 font-semibold text-fg hover:bg-white/90">
          Claim your profile
        </Link>
      </section>
    </main>
  );
}

// Search: big search box, category / style / hair-type pills, then ranked barbers for the chosen style.
import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { StyleTile } from "@/components/StyleTile";
import { DEFAULT_RADIUS_KM, HAIR_TYPES, isHairType } from "@/lib/constants";
import { capitalize } from "@/lib/format";
import { getOrigin } from "@/lib/location";
import { getPhotoUrls } from "@/lib/photos";
import { latestPhotos, searchBarbers } from "@/lib/search";
import { CATEGORIES, categoryOf, matchStyles, styleImage } from "@/lib/styles";
import { createClient } from "@/lib/supabase/server";
import type { BarberSearchResult } from "@/types";

type Params = { q?: string; style?: string; cat?: string; hair?: string; lat?: string; lng?: string; radius?: string };
type StyleRow = { id: string; slug: string; name: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const origin = await getOrigin(params);
  const hair = isHairType(params.hair) ? params.hair : undefined;
  const radiusKm = Math.min(Math.max(Number(params.radius) || DEFAULT_RADIUS_KM, 1), 100);

  const supabase = await createClient();
  const { data } = await supabase.from("styles").select("id, slug, name").order("name");
  const styles = (data ?? []) as StyleRow[];

  // Which style? Explicit ?style=, else typed text (?q=) if it matches exactly one.
  let style = styles.find((s) => s.slug === params.style);
  const matches = !style && params.q ? matchStyles(styles, params.q) : [];
  if (!style && matches.length === 1) style = matches[0];

  // Category: explicit ?cat=, else the chosen style's, else the one all typed matches share.
  const matchCats = [...new Set(matches.map((m) => categoryOf(m.slug)))];
  const cat = (CATEGORIES.find((c) => c.key === params.cat)?.key ??
    (style ? categoryOf(style.slug) : matchCats.length === 1 ? matchCats[0] : undefined)) as string | undefined;
  const catStyles = cat ? styles.filter((s) => categoryOf(s.slug) === cat) : styles;

  // Link builder that keeps the other filters.
  const link = (changes: Partial<Params>) => {
    const next: Record<string, string | undefined> = {
      style: style?.slug,
      cat,
      hair,
      lat: params.lat,
      lng: params.lng,
      radius: params.radius,
      ...changes,
    };
    const qs = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => !!e[1]));
    return `/search?${qs}`;
  };

  let results: BarberSearchResult[] = [];
  let error: string | null = null;
  let thumbs = new Map<string, { image_path: string }[]>();
  let urls = new Map<string, string>();
  if (style) {
    ({ results, error } = await searchBarbers(supabase, { styleSlug: style.slug, lat: origin.lat, lng: origin.lng, radiusKm, hair }));
    thumbs = await latestPhotos(supabase, { barberIds: results.map((r) => r.barberId), styleId: style.id, perBarber: 4, hair });
    urls = await getPhotoUrls(supabase, [...thumbs.values()].flat().map((p) => p.image_path));
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg">
          Barbers near <span className="font-semibold">{origin.label}</span>
          <span className="text-muted"> · within {radiusKm} km</span>
        </p>
        {style && (
          <Link href="/search" className="btn-primary px-5 py-2.5 text-sm">
            Clear filters
          </Link>
        )}
      </div>

      {/* Big search box */}
      <form action="/search" className="relative mt-6">
        <input
          name="q"
          defaultValue={params.q ?? style?.name ?? ""}
          placeholder="Search haircuts…"
          className="h-16 w-full rounded-xl border-2 border-line bg-white pl-6 pr-14 text-lg placeholder:text-[#9a9a9a] focus:border-fg focus:outline-none"
        />
        <button className="absolute right-4 top-1/2 -translate-y-1/2 text-accent" aria-label="Search">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </form>

      {/* Category pills */}
      <nav className="mt-6 flex flex-wrap gap-3" aria-label="Style categories">
        <Link href={link({ cat: undefined, style: undefined })} className={`pill ${!cat ? "pill-active" : ""}`}>
          All styles
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.key} href={link({ cat: c.key, style: undefined })} className={`pill ${cat === c.key ? "pill-active" : ""}`}>
            {c.label}
          </Link>
        ))}
      </nav>

      {/* Style chips within the category */}
      <div className="mt-5 flex flex-wrap gap-2">
        {catStyles.map((s) => (
          <Link key={s.slug} href={link({ style: s.slug })} className={`chip ${style?.slug === s.slug ? "chip-active" : ""}`}>
            {s.name}
          </Link>
        ))}
      </div>

      {/* Hair type */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 text-muted">Hair type:</span>
        <Link href={link({ hair: undefined })} className={`chip px-3 py-1 ${!hair ? "chip-active" : ""}`}>
          Any
        </Link>
        {HAIR_TYPES.map((h) => (
          <Link key={h} href={link({ hair: h })} className={`chip px-3 py-1 ${hair === h ? "chip-active" : ""}`}>
            {capitalize(h)}
          </Link>
        ))}
      </div>

      <div className="mt-10 border-t border-line pt-8">
        {!style ? (
          <>
            {params.q && matches.length === 0 && (
              <p className="mb-6 text-muted">
                No style matches “{params.q}”. Pick one below.
              </p>
            )}
            <h1 className="text-3xl font-bold tracking-tight">{params.q && matches.length > 1 ? `Styles matching “${params.q}”` : "Select a style"}</h1>
            <div className="mt-8 grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-4 md:grid-cols-6">
              {(matches.length > 1 ? matches : catStyles).map((s) => (
                <StyleTile key={s.slug} name={s.name} href={link({ style: s.slug })} image={styleImage(s.slug)} />
              ))}
            </div>
          </>
        ) : (
          <>
            <h1 className="text-4xl font-bold tracking-tight">
              {style.name}
              {hair && <span className="text-muted"> · {hair} hair</span>}
            </h1>
            <p className="mt-2 text-muted">
              {results.length} {results.length === 1 ? "barber" : "barbers"}, ranked by rating for this style, weighted by how many reviews back it up.
            </p>

            {error && <p className="mt-6 text-red-600">Search failed: {error}</p>}

            {!error && results.length === 0 && (
              <div className="mt-8 rounded-2xl bg-subtle p-10 text-center">
                <p className="text-xl font-semibold">No verified {style.name.toLowerCase()} work nearby yet.</p>
                {radiusKm < 100 && (
                  <Link href={link({ radius: String(Math.min(radiusKm * 2, 100)) })} className="btn-primary mt-6">
                    Search {Math.min(radiusKm * 2, 100)} km instead
                  </Link>
                )}
              </div>
            )}

            <div className="divide-y divide-line">
              {results.map((r) => {
                const photos = thumbs.get(r.barberId) ?? [];
                const [first, ...rest] = photos;
                return (
                  <ListingCard
                    key={r.barberId}
                    result={r}
                    style={style!}
                    thumbUrl={first ? urls.get(first.image_path) : undefined}
                    thumbSeed={style!.name + r.barberName}
                    extraThumbs={rest.map((p, i) => ({ url: urls.get(p.image_path), seed: style!.name + r.barberName + i }))}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

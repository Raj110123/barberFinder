// Search results: barbers near a point with verified photos of the chosen style,
// each with a strip of their latest photos of that style.
import Link from "next/link";
import { Rating } from "@/components/Rating";
import { SearchForm } from "@/components/SearchForm";
import { StyleArt } from "@/components/StyleArt";
import { DEFAULT_LOCATION, DEFAULT_RADIUS_KM, isHairType } from "@/lib/constants";
import { formatDistance } from "@/lib/format";
import { getPhotoUrls } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import type { BarberSearchResult } from "@/types";

type Params = { style?: string; hair?: string; lat?: string; lng?: string; radius?: string };
type StripPhoto = { id: string; image_path: string; hair_type: string | null; barber_id: string };

const STRIP_SIZE = 4;

function parseCoord(value: string | undefined, max: number): number | undefined {
  const n = value === undefined ? NaN : Number(value);
  return Number.isFinite(n) && Math.abs(n) <= max ? n : undefined;
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const lat = parseCoord(params.lat, 90);
  const lng = parseCoord(params.lng, 180);
  const usingDefault = lat === undefined || lng === undefined;
  const origin = usingDefault ? DEFAULT_LOCATION : { lat, lng };
  const hair = isHairType(params.hair) ? params.hair : undefined;
  const radiusKm = Math.min(Math.max(Number(params.radius) || DEFAULT_RADIUS_KM, 1), 100);

  const supabase = await createClient();
  const { data: styles } = await supabase.from("styles").select("id, slug, name").order("name");
  const style = styles?.find((s) => s.slug === params.style) as { id: string; slug: string; name: string } | undefined;

  let results: BarberSearchResult[] = [];
  let error: string | null = null;
  const strips = new Map<string, StripPhoto[]>();
  let urls = new Map<string, string>();

  if (style) {
    const { data, error: rpcError } = await supabase.rpc("search_barbers", {
      p_style_slug: style.slug,
      p_lat: origin.lat,
      p_lng: origin.lng,
      p_radius_m: radiusKm * 1000,
      p_hair_type: hair ?? null,
    });
    if (rpcError) error = rpcError.message;
    results = (data ?? []).map((r: Record<string, unknown>) => ({
      barberId: r.barber_id as string,
      barberName: r.barber_name as string,
      shopId: r.shop_id as string,
      shopName: r.shop_name as string,
      shopAddress: r.shop_address as string,
      distanceM: Number(r.distance_m),
      verifiedPhotoCount: Number(r.verified_photo_count),
      reviewCount: Number(r.review_count),
      avgRating: r.avg_rating === null ? null : Number(r.avg_rating),
      score: Number(r.score),
    }));

    // Latest photos of this style for all result barbers, in one query.
    if (results.length > 0) {
      let q = supabase
        .from("photos")
        .select("id, image_path, hair_type, barber_id, photo_styles!inner(style_id)")
        .in("barber_id", results.map((r) => r.barberId))
        .eq("verified", true)
        .eq("photo_styles.style_id", style.id)
        .order("taken_at", { ascending: false })
        .limit(results.length * 8);
      if (hair) q = q.eq("hair_type", hair);
      const { data: photos } = await q.returns<StripPhoto[]>();
      for (const p of photos ?? []) {
        const list = strips.get(p.barber_id) ?? [];
        if (list.length < STRIP_SIZE) strips.set(p.barber_id, [...list, p]);
      }
      urls = await getPhotoUrls(supabase, [...strips.values()].flat().map((p) => p.image_path));
    }
  }

  // Same search with a bigger radius, for the "no results" link.
  const wider = new URLSearchParams(
    Object.entries({ ...params, radius: String(Math.min(radiusKm * 2, 100)) }).filter(
      (e): e is [string, string] => typeof e[1] === "string",
    ),
  );

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="card p-4 md:p-5">
        <SearchForm styles={styles ?? []} initial={{ style: params.style, hair, lat, lng }} />
      </div>

      {!style ? (
        <p className="mt-12 text-muted">Choose a haircut to see barbers who do it.</p>
      ) : (
        <>
          <div className="rise mt-12">
            <p className="eyebrow">
              {results.length} {results.length === 1 ? "barber" : "barbers"} · within {radiusKm} km of{" "}
              {usingDefault ? DEFAULT_LOCATION.label : "you"}
            </p>
            <h1 className="mt-3 font-display text-5xl tracking-tight md:text-6xl">
              {style.name}
              {hair && <span className="text-muted"> on {hair} hair</span>}
            </h1>
            <p className="mt-3 text-sm text-muted">Ranked by rating for this style, weighted by how many reviews back it up.</p>
          </div>

          {error && <p className="mt-8 text-red-400">Search failed: {error}</p>}

          {!error && results.length === 0 && (
            <div className="card mt-8 p-8 text-center">
              <p className="font-display text-2xl">No verified {style.name.toLowerCase()} photos nearby yet.</p>
              {radiusKm < 100 && (
                <Link href={`/search?${wider}`} className="btn-primary mt-6">
                  Search {Math.min(radiusKm * 2, 100)} km instead
                </Link>
              )}
            </div>
          )}

          <ol className="mt-8 space-y-4">
            {results.map((r, i) => {
              const strip = strips.get(r.barberId) ?? [];
              return (
                <li key={r.barberId} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                  <Link
                    href={`/barbers/${r.barberId}?style=${style.slug}`}
                    className="group card flex flex-col gap-5 p-5 transition-colors hover:border-brass/50 md:flex-row md:items-center md:p-6"
                  >
                    <div className="flex flex-1 gap-5">
                      <span className={`font-display text-5xl leading-none ${i === 0 ? "text-brass" : "text-line"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-2xl tracking-tight group-hover:text-brass-light">{r.barberName}</h2>
                        <div className="mt-1 truncate text-sm text-muted">
                          {r.shopName} · {r.shopAddress}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                          <Rating value={r.avgRating} count={r.reviewCount} />
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          <span className="rounded-full bg-ok/10 px-2.5 py-1 text-ok ring-1 ring-ok/30">
                            ✓ {r.verifiedPhotoCount} verified {r.verifiedPhotoCount === 1 ? "cut" : "cuts"}
                          </span>
                          <span className="rounded-full bg-char px-2.5 py-1 text-muted ring-1 ring-line">
                            📍 {formatDistance(r.distanceM)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {strip.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 md:w-[22rem]">
                        {strip.map((p) => {
                          const url = urls.get(p.image_path);
                          return (
                            <div key={p.id} className="relative aspect-square overflow-hidden rounded-lg ring-1 ring-line">
                              {url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={url} alt={style.name} loading="lazy" className="h-full w-full object-cover" />
                              ) : (
                                <StyleArt label={style.name} seed={style.name + p.hair_type} compact />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </main>
  );
}

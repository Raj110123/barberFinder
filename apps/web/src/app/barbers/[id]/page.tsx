// Barber profile: details, portfolio grouped by style in accordions, shop card on the right.
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoTile } from "@/components/PhotoTile";
import { Rating, StarBadge } from "@/components/Rating";
import { PromiseCard } from "@/components/SideCards";
import { directionsUrl, formatDate } from "@/lib/format";
import { getPhotoUrls } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

interface ShopRow {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string | null;
}
interface BarberRow {
  id: string;
  name: string;
  bio: string | null;
  instagram_handle: string | null;
  shop: ShopRow | null;
}
interface StatRow {
  style_id: string;
  verified_photo_count: number;
  review_count: number;
  avg_rating: number | null;
}
interface PhotoRow {
  id: string;
  image_path: string;
  hair_type: string | null;
  taken_at: string;
  photo_styles: { style_id: string }[];
  reviews: { rating: number; comment: string | null }[];
}
interface HistoryRow {
  started_at: string;
  ended_at: string | null;
  shop: { name: string; city: string } | null;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function BarberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ style?: string }>;
}) {
  const { id } = await params;
  const { style: styleFilter } = await searchParams;
  const supabase = await createClient();

  const { data: barber } = await supabase
    .from("barbers")
    .select("id, name, bio, instagram_handle, shop:current_shop_id(id, name, address, city, phone)")
    .eq("id", id)
    .maybeSingle<BarberRow>();
  if (!barber) notFound();

  const [{ data: styles }, { data: stats }, { data: photos }, { data: history }] = await Promise.all([
    supabase.from("styles").select("id, slug, name"),
    supabase
      .from("barber_style_stats")
      .select("style_id, verified_photo_count, review_count, avg_rating")
      .eq("barber_id", id)
      .returns<StatRow[]>(),
    supabase
      .from("photos")
      .select("id, image_path, hair_type, taken_at, photo_styles(style_id), reviews(rating, comment)")
      .eq("barber_id", id)
      .eq("verified", true)
      .order("taken_at", { ascending: false })
      .returns<PhotoRow[]>(),
    supabase
      .from("barber_shop_history")
      .select("started_at, ended_at, shop:shop_id(name, city)")
      .eq("barber_id", id)
      .order("started_at", { ascending: false })
      .returns<HistoryRow[]>(),
  ]);

  const styleById = new Map((styles ?? []).map((s) => [s.id as string, s as { id: string; slug: string; name: string }]));
  const sortedStats = [...(stats ?? [])].sort((a, b) => b.verified_photo_count - a.verified_photo_count);
  const allPhotos = photos ?? [];
  const urls = await getPhotoUrls(supabase, allPhotos.map((p) => p.image_path));
  const allRatings = allPhotos.flatMap((p) => p.reviews.map((r) => r.rating));
  const overall = allRatings.length ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length : null;
  const openSlug = styleFilter ?? (sortedStats[0] ? styleById.get(sortedStats[0].style_id)?.slug : undefined);
  const shop = barber.shop;
  const firstName = barber.name.split(" ")[0];

  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <nav className="text-sm text-muted">
          <Link href="/" className="hover:text-fg">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/search" className="hover:text-fg">
            Barbers
          </Link>{" "}
          / <span className="text-fg">{barber.name}</span>
        </nav>

        {/* Header */}
        <div className="mt-6 flex items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-2xl font-bold text-accent">
            {initials(barber.name)}
          </div>
          <div>
            <h1 className="text-4xl font-bold tracking-tight">{barber.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem] text-muted">
              {overall !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <StarBadge />
                  <span className="underline decoration-dotted underline-offset-[5px]">
                    {overall.toFixed(2)} ({allRatings.length} reviews)
                  </span>
                </span>
              )}
              {barber.instagram_handle && (
                <a href={`https://instagram.com/${barber.instagram_handle}`} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
                  @{barber.instagram_handle}
                </a>
              )}
            </div>
          </div>
        </div>

        {barber.bio && <p className="mt-6 max-w-2xl text-lg text-fg/80">{barber.bio}</p>}

        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-ok-soft px-3 py-1.5 font-semibold text-ok">✓ {allPhotos.length} verified cuts</span>
          <span className="rounded-full bg-subtle px-3 py-1.5">{sortedStats.length} styles</span>
          <span className="rounded-full bg-subtle px-3 py-1.5">{allRatings.length} reviews</span>
        </div>

        {/* Portfolio by style (accordions) */}
        <section className="mt-12">
          <h2 className="text-3xl font-bold tracking-tight">Portfolio</h2>
          <p className="mt-1 text-muted">Only verified photos: taken at the shop and confirmed by the customer.</p>

          <div className="mt-6 space-y-3">
            {sortedStats.length === 0 && <p className="text-muted">No verified photos yet.</p>}
            {sortedStats.map((s) => {
              const st = styleById.get(s.style_id);
              if (!st) return null;
              const stylePhotos = allPhotos.filter((p) => p.photo_styles.some((ps) => ps.style_id === st.id));
              return (
                <details key={st.id} open={st.slug === openSlug} className="group rounded-2xl border border-line bg-white open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 [&::-webkit-details-marker]:hidden">
                    <span className="text-base font-medium uppercase tracking-[0.2em] md:text-lg">{st.name}</span>
                    <span className="flex items-center gap-4">
                      <span className="hidden text-sm text-muted sm:inline">
                        {s.verified_photo_count} {s.verified_photo_count === 1 ? "cut" : "cuts"}
                      </span>
                      <span className="text-2xl font-light leading-none transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <div className="border-t border-line px-6 pb-6 pt-5">
                    <Rating value={s.avg_rating} count={s.review_count} />
                    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                      {stylePhotos.map((p) => (
                        <PhotoTile
                          key={p.id}
                          imageUrl={urls.get(p.image_path)}
                          styleNames={p.photo_styles.map((ps) => styleById.get(ps.style_id)?.name ?? "")}
                          hairType={p.hair_type}
                          takenAt={p.taken_at}
                          rating={p.reviews[0]?.rating ?? null}
                          comment={p.reviews[0]?.comment ?? null}
                        />
                      ))}
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        {/* Shop history */}
        {history && history.length > 0 && (
          <section className="mb-10 mt-14">
            <h2 className="text-2xl font-bold tracking-tight">Where {firstName} has worked</h2>
            <p className="mt-1 text-sm text-muted">The portfolio follows the barber, not the salon.</p>
            <ol className="mt-6 border-l-2 border-line pl-6">
              {history.map((h, i) => (
                <li key={i} className="relative pb-6 last:pb-0">
                  <span className={`absolute -left-[1.95rem] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white ${h.ended_at ? "bg-line" : "bg-accent"}`} />
                  <div className="font-semibold">
                    {h.shop?.name}
                    <span className="font-normal text-muted">, {h.shop?.city}</span>
                  </div>
                  <div className="text-sm text-muted">
                    {formatDate(h.started_at)} – {h.ended_at ? formatDate(h.ended_at) : <span className="font-medium text-accent">present</span>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {/* Right column */}
      <aside className="space-y-5 self-start lg:sticky lg:top-28">
        {shop ? (
          <div className="card p-6">
            <p className="eyebrow">Cutting at</p>
            <div className="mt-2 text-xl font-bold">{shop.name}</div>
            <div className="mt-1 text-[0.95rem] text-muted">
              {shop.address}, {shop.city}
            </div>
            {shop.phone && <div className="mt-1 text-[0.95rem] text-muted">{shop.phone}</div>}
            <a href={directionsUrl(shop.name, shop.address, shop.city)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 w-full">
              Get directions
            </a>
          </div>
        ) : (
          <div className="card p-6 text-muted">Not currently at a shop</div>
        )}
        <PromiseCard />
      </aside>
    </main>
  );
}

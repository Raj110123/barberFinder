// Barber profile: cover, stats, current shop, ratings per style, verified portfolio, shop history.
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoTile } from "@/components/PhotoTile";
import { Rating, Stars } from "@/components/Rating";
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
  const activeStyle = (styles ?? []).find((s) => s.slug === styleFilter) as { id: string; slug: string; name: string } | undefined;
  const sortedStats = [...(stats ?? [])].sort((a, b) => b.verified_photo_count - a.verified_photo_count);
  const allPhotos = photos ?? [];
  const shownPhotos = allPhotos.filter((p) => !activeStyle || p.photo_styles.some((ps) => ps.style_id === activeStyle.id));
  const photoUrls = await getPhotoUrls(supabase, shownPhotos.map((p) => p.image_path));
  const allRatings = allPhotos.flatMap((p) => p.reviews.map((r) => r.rating));
  const overall = allRatings.length ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length : null;
  const activeStat = activeStyle ? sortedStats.find((s) => s.style_id === activeStyle.id) : undefined;
  const shop = barber.shop;
  const firstName = barber.name.split(" ")[0];

  return (
    <main>
      {/* ── Cover ─────────────────────────────────────── */}
      <div className="relative h-44 overflow-hidden border-b border-line md:h-56">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 120% at 10% 0%, rgb(201 162 91 / 0.28), transparent 60%), radial-gradient(60% 120% at 90% 100%, rgb(39 70 138 / 0.25), transparent 60%), #141210",
          }}
        />
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "repeating-linear-gradient(45deg, #fff 0 1px, transparent 1px 12px)" }} />
        <div className="barber-pole absolute inset-y-0 right-10 w-3 opacity-70" aria-hidden />
      </div>

      <div className="mx-auto max-w-6xl px-5">
        {/* ── Header ────────────────────────────────── */}
        <div className="-mt-14 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="rise flex items-end gap-5">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-char font-display text-4xl text-brass ring-4 ring-ink">
              {initials(barber.name)}
            </div>
            <div className="pb-1">
              <h1 className="font-display text-4xl tracking-tight md:text-5xl">{barber.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                {overall !== null && (
                  <span className="inline-flex items-center gap-2">
                    <Stars value={overall} />
                    <span className="text-bone">{overall.toFixed(1)}</span> overall
                  </span>
                )}
                {barber.instagram_handle && (
                  <a
                    href={`https://instagram.com/${barber.instagram_handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-bone underline decoration-brass/60 underline-offset-4 hover:decoration-brass"
                  >
                    @{barber.instagram_handle}
                  </a>
                )}
              </div>
            </div>
          </div>

          {shop ? (
            <div className="rise card p-5 md:w-80" style={{ animationDelay: "80ms" }}>
              <p className="eyebrow">Cutting at</p>
              <div className="mt-2 font-display text-xl">{shop.name}</div>
              <div className="mt-1 text-sm text-muted">
                {shop.address}, {shop.city}
              </div>
              {shop.phone && <div className="mt-1 text-sm text-muted">{shop.phone}</div>}
              <a href={directionsUrl(shop.name, shop.address, shop.city)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 w-full">
                Get directions
              </a>
            </div>
          ) : (
            <div className="text-sm text-muted">Not currently at a shop</div>
          )}
        </div>

        {barber.bio && <p className="mt-8 max-w-2xl font-display text-xl italic text-bone/90">“{barber.bio}”</p>}

        {/* ── Stats ─────────────────────────────────── */}
        <dl className="mt-10 grid grid-cols-3 gap-4 border-y border-line py-6 md:max-w-2xl">
          {[
            { v: allPhotos.length, l: "verified cuts" },
            { v: allRatings.length, l: "reviews" },
            { v: sortedStats.length, l: "styles" },
          ].map((s) => (
            <div key={s.l}>
              <dd className="font-display text-4xl">{s.v}</dd>
              <dt className="text-sm text-muted">{s.l}</dt>
            </div>
          ))}
        </dl>

        {/* ── Styles ────────────────────────────────── */}
        <section className="mt-12">
          <p className="eyebrow">Specialties</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/barbers/${id}`} className={`chip ${!activeStyle ? "chip-active" : ""}`}>
              All styles
            </Link>
            {sortedStats.map((s) => {
              const st = styleById.get(s.style_id);
              if (!st) return null;
              const active = activeStyle?.id === st.id;
              return (
                <Link key={s.style_id} href={`/barbers/${id}?style=${st.slug}`} className={`chip ${active ? "chip-active" : ""}`}>
                  {st.name}
                  <span className={active ? "text-ink/70" : "text-muted"}>
                    {s.verified_photo_count} · ★ {s.avg_rating === null ? "–" : Number(s.avg_rating).toFixed(1)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ── Portfolio ─────────────────────────────── */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-3xl tracking-tight">{activeStyle ? `${activeStyle.name} portfolio` : "Portfolio"}</h2>
            {activeStat && <Rating value={activeStat.avg_rating} count={activeStat.review_count} />}
          </div>
          <p className="mt-1 text-sm text-muted">Only verified photos: taken at the shop and confirmed by the customer.</p>

          {shownPhotos.length === 0 ? (
            <p className="mt-8 text-muted">No verified photos yet.</p>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {shownPhotos.map((p, i) => (
                <div key={p.id} className="rise" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                  <PhotoTile
                    imageUrl={photoUrls.get(p.image_path)}
                    styleNames={p.photo_styles.map((ps) => styleById.get(ps.style_id)?.name ?? "")}
                    hairType={p.hair_type}
                    takenAt={p.taken_at}
                    rating={p.reviews[0]?.rating ?? null}
                    comment={p.reviews[0]?.comment ?? null}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Shop history ──────────────────────────── */}
        {history && history.length > 0 && (
          <section className="mb-20 mt-16">
            <p className="eyebrow">Career</p>
            <h2 className="mt-3 font-display text-3xl tracking-tight">Where {firstName} has cut</h2>
            <p className="mt-1 text-sm text-muted">The portfolio follows the barber, not the salon.</p>
            <ol className="mt-6 space-y-0 border-l border-line pl-6">
              {history.map((h, i) => (
                <li key={i} className="relative pb-6 last:pb-0">
                  <span
                    className={`absolute -left-[1.85rem] top-1.5 h-3 w-3 rounded-full ring-4 ring-ink ${h.ended_at ? "bg-line" : "bg-brass"}`}
                  />
                  <div className="font-medium">
                    {h.shop?.name}
                    <span className="text-muted">, {h.shop?.city}</span>
                  </div>
                  <div className="text-sm text-muted">
                    {formatDate(h.started_at)} – {h.ended_at ? formatDate(h.ended_at) : <span className="text-brass">present</span>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}

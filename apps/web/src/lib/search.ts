// Shared queries for the home and search pages.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BarberSearchResult, HairType } from "@/types";

export async function searchBarbers(
  supabase: SupabaseClient,
  opts: { styleSlug: string; lat: number; lng: number; radiusKm: number; hair?: HairType },
): Promise<{ results: BarberSearchResult[]; error: string | null }> {
  const { data, error } = await supabase.rpc("search_barbers", {
    p_style_slug: opts.styleSlug,
    p_lat: opts.lat,
    p_lng: opts.lng,
    p_radius_m: opts.radiusKm * 1000,
    p_hair_type: opts.hair ?? null,
  });
  const results = (data ?? []).map((r: Record<string, unknown>) => ({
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
  return { results, error: error?.message ?? null };
}

export type ThumbPhoto = { id: string; image_path: string; hair_type: string | null; barber_id: string };

/** Latest verified photos of one style for several barbers, grouped by barber. */
export async function latestPhotos(
  supabase: SupabaseClient,
  opts: { barberIds: string[]; styleId: string; perBarber: number; hair?: HairType },
): Promise<Map<string, ThumbPhoto[]>> {
  const grouped = new Map<string, ThumbPhoto[]>();
  if (opts.barberIds.length === 0) return grouped;
  let q = supabase
    .from("photos")
    .select("id, image_path, hair_type, barber_id, photo_styles!inner(style_id)")
    .in("barber_id", opts.barberIds)
    .eq("verified", true)
    .eq("photo_styles.style_id", opts.styleId)
    .order("taken_at", { ascending: false })
    .limit(opts.barberIds.length * Math.max(opts.perBarber * 2, 6));
  if (opts.hair) q = q.eq("hair_type", opts.hair);
  const { data } = await q.returns<ThumbPhoto[]>();
  for (const p of data ?? []) {
    const list = grouped.get(p.barber_id) ?? [];
    if (list.length < opts.perBarber) grouped.set(p.barber_id, [...list, p]);
  }
  return grouped;
}

"use server";

// The customer's confirmation runs on our server, which calls the database function.
// No login needed: the secret link is the proof.
import { createClient } from "@/lib/supabase/server";
import { isHairType } from "@/lib/constants";

export async function confirmByLink(input: {
  token: string;
  hairType: string | null;
  rating: number;
  comment: string;
  lat: number | null;
  lng: number | null;
}): Promise<{ error: string | null; result: "verified" | "confirmed" | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_by_link", {
    p_token: input.token,
    p_hair_type: isHairType(input.hairType ?? undefined) ? input.hairType : null,
    p_rating: input.rating,
    p_comment: input.comment,
    p_lat: input.lat,
    p_lng: input.lng,
  });
  if (error) return { error: error.message, result: null };
  return { error: null, result: data === "verified" ? "verified" : "confirmed" };
}

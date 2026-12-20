"use server";

// Dashboard actions run on our server, which calls Supabase with the user's session cookie.
// The browser only talks to our own site, so flaky browser→Supabase connections can't break them.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error: string | null };

export async function claimProfile(code: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("claim_barber_profile", { p_code: code });
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { error: null };
}

export async function createProfile(name: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_barber_profile", { p_name: name });
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { error: null };
}

export async function updateProfile(
  barberId: string,
  fields: { name: string; bio: string | null; instagram_handle: string | null },
): Promise<ActionResult> {
  const supabase = await createClient();
  // Row-level security + column grants still decide what this user may change.
  const { error } = await supabase.from("barbers").update(fields).eq("id", barberId);
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  revalidatePath(`/barbers/${barberId}`);
  return { error: null };
}

// Barber creates a single-use confirm link for one photo. Returns the secret token.
export async function createConfirmLink(
  photoId: string,
  phone: string,
): Promise<{ error: string | null; token: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_confirm_link", { p_photo_id: photoId, p_phone: phone });
  if (error) return { error: error.message, token: null };
  return { error: null, token: data as string };
}

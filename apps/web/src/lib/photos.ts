// Signed URLs for files in the private "photos" bucket.
// Storage rules only allow a file to be read when its photos row is readable.
import type { SupabaseClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "photos";
const URL_TTL_SECONDS = 60 * 60; // 1 hour: pages are rendered per request

/** Returns a map of image_path -> signed URL. Paths with no file (e.g. sample "seed/" data) are left out. */
export async function getPhotoUrls(supabase: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  const real = paths.filter((p) => !p.startsWith("seed/"));
  const urls = new Map<string, string>();
  if (real.length === 0) return urls;

  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(real, URL_TTL_SECONDS);
  if (error || !data) return urls;

  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

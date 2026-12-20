// Where to search from: URL (?lat&lng) > remembered location cookie > default city.
import { cookies } from "next/headers";
import { DEFAULT_LOCATION } from "@/lib/constants";

export const LOCATION_COOKIE = "bf_loc";

export interface Origin {
  lat: number;
  lng: number;
  label: string;
  isDefault: boolean;
}

function valid(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

export async function getOrigin(params?: { lat?: string; lng?: string }): Promise<Origin> {
  const lat = Number(params?.lat);
  const lng = Number(params?.lng);
  if (params?.lat && params?.lng && valid(lat, lng)) return { lat, lng, label: "Your location", isDefault: false };

  const saved = (await cookies()).get(LOCATION_COOKIE)?.value;
  if (saved) {
    const [a, b, ...rest] = decodeURIComponent(saved).split(",");
    const sLat = Number(a);
    const sLng = Number(b);
    if (valid(sLat, sLng)) return { lat: sLat, lng: sLng, label: rest.join(",") || "Your location", isDefault: false };
  }
  return { ...DEFAULT_LOCATION, isDefault: true };
}

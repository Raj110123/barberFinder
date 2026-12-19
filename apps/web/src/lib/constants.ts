import type { HairType } from "@/types";

// Used when the visitor hasn't shared their location. Matches the sample data city.
export const DEFAULT_LOCATION = { lat: 19.0596, lng: 72.8295, label: "Bandra, Mumbai" };

export const DEFAULT_RADIUS_KM = 15;

export const HAIR_TYPES: HairType[] = ["straight", "wavy", "curly", "coily", "thin", "receding"];

export function isHairType(value: string | undefined): value is HairType {
  return !!value && (HAIR_TYPES as string[]).includes(value);
}

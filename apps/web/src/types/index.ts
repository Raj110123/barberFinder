// Shared types mirroring supabase/migrations/*_initial_schema.sql.
// Later these can be generated automatically with `supabase gen types`.

export type UserRole = "customer" | "barber";
export type HairType = "straight" | "wavy" | "curly" | "coily" | "thin" | "receding";

export interface Profile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
}

export interface Shop {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone: string | null;
}

export interface Barber {
  id: string;
  profileId: string | null; // null until the barber signs up and claims the profile
  name: string;
  bio: string | null;
  instagramHandle: string | null;
  currentShopId: string | null;
}

export interface Style {
  id: string;
  slug: string; // e.g. "low-taper"
  name: string; // e.g. "Low taper"
}

export interface Photo {
  id: string;
  barberId: string;
  customerId: string | null;
  shopId: string | null;
  imagePath: string; // path in Supabase Storage
  hairType: HairType | null;
  takenAt: string; // ISO timestamp
  locationVerified: boolean;
  customerConfirmedAt: string | null;
  verified: boolean; // locationVerified && customer confirmed
  styleIds: string[];
}

export interface Review {
  id: string;
  photoId: string;
  customerId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string | null;
  createdAt: string;
}

// Row returned by the search_barbers() database function.
export interface BarberSearchResult {
  barberId: string;
  barberName: string;
  shopId: string;
  shopName: string;
  shopAddress: string;
  distanceM: number;
  verifiedPhotoCount: number;
  reviewCount: number;
  avgRating: number | null;
  score: number; // weighted rating used for ranking (see weighted_ranking migration)
}

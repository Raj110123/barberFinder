// Barber dashboard: claim/create a profile, edit it, upload photos, see verification status.
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarberProfileForm } from "@/components/BarberProfileForm";
import { ClaimBarber } from "@/components/ClaimBarber";
import { PhotoTile } from "@/components/PhotoTile";
import { SendToCustomer } from "@/components/SendToCustomer";
import { UploadPhoto } from "@/components/UploadPhoto";
import { getPhotoUrls } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

interface BarberRow {
  id: string;
  name: string;
  bio: string | null;
  instagram_handle: string | null;
  shop: { name: string; address: string; city: string } | null;
}
interface PhotoRow {
  id: string;
  image_path: string;
  hair_type: string | null;
  taken_at: string;
  location_verified: boolean;
  customer_confirmed_at: string | null;
  verified: boolean;
  photo_styles: { style_id: string }[];
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: barber } = await supabase
    .from("barbers")
    .select("id, name, bio, instagram_handle, shop:current_shop_id(name, address, city)")
    .eq("profile_id", user.id)
    .maybeSingle<BarberRow>();

  const header = (
    <div className="flex items-center justify-between">
      <h1 className="text-4xl font-bold tracking-tight">{barber ? barber.name : "Barber dashboard"}</h1>
      <form action="/auth/signout" method="post" className="flex items-center gap-3 text-sm text-muted">
        <span>{user.email}</span>
        <button className="underline hover:text-fg">Sign out</button>
      </form>
    </div>
  );

  if (!barber) {
    return (
      <main className="mx-auto max-w-4xl space-y-10 px-5 py-12">
        {header}
        <ClaimBarber />
      </main>
    );
  }

  const [{ data: styles }, { data: photos }] = await Promise.all([
    supabase.from("styles").select("id, name").order("name"),
    supabase
      .from("photos")
      .select("id, image_path, hair_type, taken_at, location_verified, customer_confirmed_at, verified, photo_styles(style_id)")
      .eq("barber_id", barber.id)
      .order("taken_at", { ascending: false })
      .limit(60)
      .returns<PhotoRow[]>(),
  ]);
  const styleName = new Map((styles ?? []).map((s) => [s.id as string, s.name as string]));
  const urls = await getPhotoUrls(supabase, (photos ?? []).map((p) => p.image_path));
  const verifiedCount = (photos ?? []).filter((p) => p.verified).length;

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-5 py-12">
      {header}

      <section className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span>
          {barber.shop ? (
            <>
              Works at <strong>{barber.shop.name}</strong>, {barber.shop.address}
            </>
          ) : (
            <span className="text-warn">Not linked to a shop yet</span>
          )}
        </span>
        <Link href={`/barbers/${barber.id}`} className="font-medium text-fg underline decoration-accent/50 underline-offset-4">
          View public profile
        </Link>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-2xl font-bold tracking-tight">Profile</h2>
        <BarberProfileForm barber={barber} />
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-2xl font-bold tracking-tight">Upload a cut</h2>
        <p className="text-sm text-muted">
          Take the photo at your shop so it can be location-verified. It goes public once the customer confirms it.
        </p>
        <UploadPhoto barberId={barber.id} styles={styles ?? []} hasShop={!!barber.shop} />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">
          Your photos{" "}
          <span className="text-sm font-normal text-muted">
            {photos?.length ?? 0} total · {verifiedCount} verified (public)
          </span>
        </h2>
        {!photos || photos.length === 0 ? (
          <p className="text-muted">No photos yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p) => (
              <div key={p.id}>
                <PhotoTile
                  imageUrl={urls.get(p.image_path)}
                  verified={p.verified}
                  note={
                    p.verified
                      ? undefined
                      : p.customer_confirmed_at
                        ? "Customer confirmed, but not together, so not counted"
                        : "Waiting for customer"
                  }
                  styleNames={p.photo_styles.map((ps) => styleName.get(ps.style_id) ?? "")}
                  hairType={p.hair_type}
                  takenAt={p.taken_at}
                  rating={null}
                  comment={null}
                />
                {!p.customer_confirmed_at && <SendToCustomer photoId={p.id} barberName={barber.name} />}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

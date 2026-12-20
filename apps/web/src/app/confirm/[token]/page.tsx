// Page the customer opens from the barber's WhatsApp link.
import Link from "next/link";
import { ConfirmForm } from "@/components/ConfirmForm";
import { PhotoTile } from "@/components/PhotoTile";
import { getPhotoUrls } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Confirm your haircut · Barber Finder", robots: { index: false } };

interface LinkRow {
  status: "open" | "used" | "expired";
  barber_name: string;
  shop_name: string | null;
  image_path: string | null;
  taken_at: string;
  style_names: string | null;
}

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_confirm_link", { p_token: token });
  const link = (data as LinkRow[] | null)?.[0];

  if (!link || link.status !== "open") {
    const message = !link
      ? "This link isn't valid. Check you opened the whole link from your barber's message."
      : link.status === "used"
        ? "This cut has already been confirmed. Thanks!"
        : "This link has expired. Ask your barber to send a new one.";
    return (
      <main className="mx-auto max-w-lg px-5 py-16 text-center">
        <h1 className="text-2xl font-bold">{link?.status === "used" ? "All done" : "Link not available"}</h1>
        <p className="mt-3 text-muted">{message}</p>
        <Link href="/" className="btn-ghost mt-8 inline-flex px-5 py-3">
          Find a barber
        </Link>
      </main>
    );
  }

  const urls = await getPhotoUrls(supabase, link.image_path ? [link.image_path] : []);
  const styles = link.style_names ? link.style_names.split(", ") : [];

  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <p className="eyebrow">Confirm your haircut</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Is this your cut by {link.barber_name}?</h1>
      {link.shop_name && <p className="mt-1 text-muted">at {link.shop_name}</p>}

      <div className="mx-auto mt-6 max-w-xs">
        <PhotoTile
          imageUrl={link.image_path ? urls.get(link.image_path) : undefined}
          verified={false}
          styleNames={styles}
          hairType={null}
          takenAt={link.taken_at}
          rating={null}
          comment={null}
        />
      </div>

      <div className="mt-8">
        <ConfirmForm token={token} barberName={link.barber_name} />
      </div>
    </main>
  );
}

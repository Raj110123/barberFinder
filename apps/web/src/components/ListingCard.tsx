// One barber in a list: verified label, rating, key facts, and a thumbnail with a "View" button.
import Link from "next/link";
import { Rating } from "@/components/Rating";
import { StyleArt } from "@/components/StyleArt";
import { formatDistance } from "@/lib/format";
import type { BarberSearchResult } from "@/types";

interface Props {
  result: BarberSearchResult;
  style: { slug: string; name: string };
  thumbUrl?: string;
  thumbSeed?: string;
  extraThumbs?: { url?: string; seed: string }[];
}

export function ListingCard({ result: r, style, thumbUrl, thumbSeed, extraThumbs = [] }: Props) {
  const href = `/barbers/${r.barberId}?style=${style.slug}`;
  return (
    <article className="flex gap-5 py-7 sm:gap-8">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[0.8rem] font-semibold uppercase tracking-wide text-ok">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <path d="M12 2 4 5v6c0 5 3.4 9.6 8 11 4.6-1.4 8-6 8-11V5l-8-3Zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.9-4.9 1.4 1.4-6.3 6.3Z" />
          </svg>
          Verified work
        </div>
        <h3 className="mt-2 text-xl font-bold tracking-tight">
          <Link href={href} className="hover:underline">
            {r.barberName}
          </Link>
        </h3>
        <div className="mt-2">
          <Rating value={r.avgRating} count={r.reviewCount} />
        </div>
        <div className="mt-1.5 text-[0.95rem]">
          <span className="font-semibold">
            {r.verifiedPhotoCount} verified {style.name.toLowerCase()} {r.verifiedPhotoCount === 1 ? "cut" : "cuts"}
          </span>
          <span className="text-muted"> • {formatDistance(r.distanceM)} away</span>
        </div>

        <hr className="my-4 border-t border-dashed border-line" />

        <ul className="space-y-2 text-[0.95rem] text-muted">
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted" />
            <span>
              <span className="font-semibold text-fg">Shop</span>: {r.shopName}, {r.shopAddress}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted" />
            <span>
              <span className="font-semibold text-fg">Specialty</span>: {style.name}
            </span>
          </li>
        </ul>

        {extraThumbs.length > 0 && (
          <div className="mt-4 flex gap-2">
            {extraThumbs.map((t, i) => (
              <span key={i} className="relative h-14 w-14 overflow-hidden rounded-lg bg-subtle">
                {t.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <StyleArt label={style.name} seed={t.seed} compact />
                )}
              </span>
            ))}
          </div>
        )}

        <Link href={href} className="btn-ghost mt-5 px-5 py-2.5 text-[0.95rem]">
          View portfolio
        </Link>
      </div>

      <div className="flex w-32 shrink-0 flex-col items-center sm:w-44">
        <Link href={href} className="relative block aspect-square w-full overflow-hidden rounded-2xl bg-subtle">
          {thumbUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbUrl} alt={`${style.name} by ${r.barberName}`} className="h-full w-full object-cover" />
          ) : (
            <StyleArt label={style.name} seed={thumbSeed ?? style.name} compact />
          )}
        </Link>
        <Link href={href} className="btn-accent relative -mt-5 w-24 sm:w-28">
          View
        </Link>
      </div>
    </article>
  );
}

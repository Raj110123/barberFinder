// One portfolio photo. Shows the image when there is one, otherwise styled placeholder art (sample data).
import { Stars } from "@/components/Rating";
import { StyleArt } from "@/components/StyleArt";
import { capitalize, formatDate } from "@/lib/format";

interface Props {
  imageUrl?: string;
  verified?: boolean; // default true (public pages only show verified photos)
  note?: string;
  styleNames: string[];
  hairType: string | null;
  takenAt: string;
  rating: number | null;
  comment: string | null;
}

export function PhotoTile({ imageUrl, verified = true, note, styleNames, hairType, takenAt, rating, comment }: Props) {
  const label = styleNames.filter(Boolean).join(" + ");
  return (
    <figure className="group card overflow-hidden transition-colors hover:border-brass/50">
      <div className="relative aspect-[4/5] overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
          {imageUrl ? (
            // Plain <img>: signed URLs change every hour, so Next's image optimizer wouldn't cache them anyway.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`${label}${hairType ? ` on ${hairType} hair` : ""}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <StyleArt label={label} sub={hairType ? `${hairType} hair` : undefined} seed={styleNames[0]} />
          )}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/80 to-transparent" />
        {verified ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/70 px-2.5 py-1 text-[0.7rem] font-medium text-ok ring-1 ring-ok/40 backdrop-blur">
            ✓ Verified
          </span>
        ) : (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/70 px-2.5 py-1 text-[0.7rem] font-medium text-warn ring-1 ring-warn/40 backdrop-blur">
            Not verified yet
          </span>
        )}
        {imageUrl && hairType && (
          <span className="absolute bottom-2.5 left-2.5 text-xs text-bone/80">{capitalize(hairType)} hair</span>
        )}
      </div>
      <figcaption className="space-y-1.5 p-3.5 text-sm">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{formatDate(takenAt)}</span>
          {rating !== null && <Stars value={rating} className="text-[0.8rem]" />}
        </div>
        {note && <p className="text-xs text-muted">{note}</p>}
        {comment && <p className="font-display italic leading-snug text-bone/90">“{comment}”</p>}
      </figcaption>
    </figure>
  );
}

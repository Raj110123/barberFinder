// Square style tile with label underneath (image from public/styles/ if present).
import Link from "next/link";
import { StyleArt } from "@/components/StyleArt";

export function StyleTile({ name, href, image, active = false }: { name: string; href: string; image: string | null; active?: boolean }) {
  return (
    <Link href={href} className="group flex flex-col items-center text-center">
      <span
        className={`relative block aspect-square w-full overflow-hidden rounded-2xl bg-subtle ring-offset-2 transition ${active ? "ring-2 ring-fg" : "group-hover:ring-2 group-hover:ring-line"}`}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <StyleArt label={name} seed={name} compact />
        )}
      </span>
      <span className="mt-2.5 text-[0.95rem] leading-snug">{name}</span>
    </Link>
  );
}

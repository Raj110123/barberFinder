// Style categories (used for filter pills) and optional tile images from public/styles/.
import fs from "node:fs";
import path from "node:path";

export const CATEGORIES = [
  { key: "fades", label: "Fades", slugs: ["low-fade", "mid-fade", "high-fade", "skin-fade", "burst-fade"] },
  { key: "tapers", label: "Tapers", slugs: ["low-taper", "mid-taper", "high-taper"] },
  { key: "short", label: "Short cuts", slugs: ["buzz-cut", "crew-cut", "textured-crop", "french-crop"] },
  { key: "classic", label: "Classic & long", slugs: ["pompadour", "quiff", "undercut", "mullet"] },
  { key: "beard", label: "Beard & line-up", slugs: ["beard-trim", "line-up"] },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export function categoryOf(slug: string): CategoryKey | undefined {
  return CATEGORIES.find((c) => (c.slugs as readonly string[]).includes(slug))?.key;
}

const IMAGE_DIR = path.join(process.cwd(), "public", "styles");
const EXTS = ["jpg", "jpeg", "png", "webp"];

/** URL of /public/styles/<slug>.<ext> if that file exists, else null. */
export function styleImage(slug: string): string | null {
  for (const ext of EXTS) {
    if (fs.existsSync(path.join(IMAGE_DIR, `${slug}.${ext}`))) return `/styles/${slug}.${ext}`;
  }
  return null;
}

/** Loose match of typed text to styles: "low taper", "Low-Taper", "taper"… */
export function matchStyles<T extends { slug: string; name: string }>(styles: T[], query: string): T[] {
  const q = query.trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  if (!q) return [];
  const exact = styles.filter((s) => s.name.toLowerCase() === q || s.slug.replace(/-/g, " ") === q);
  if (exact.length) return exact;
  return styles.filter((s) => s.name.toLowerCase().includes(q) || q.split(" ").every((w) => s.name.toLowerCase().includes(w)));
}

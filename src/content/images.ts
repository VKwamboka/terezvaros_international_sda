import meta from "./image-meta.json";

/**
 * An image is either the name of a photo bundled with the site
 * (public/images/<name>.webp) or an uploaded file from the media library,
 * which comes with its own URL and size.
 */
export type ImageRef = string | { src: string; width: number; height: number };

export type ResolvedImage = { src: string; width: number; height: number };

export function resolveImage(ref: ImageRef | null | undefined): ResolvedImage | null {
  if (!ref) return null;
  if (typeof ref === "string") {
    const info = meta[ref as keyof typeof meta];
    return info ? { src: `/images/${ref}.webp`, width: info.width, height: info.height } : null;
  }
  return ref.src ? ref : null;
}

/** Path or URL, for metadata and structured data. */
export const imagePath = (ref: ImageRef | null | undefined) => resolveImage(ref)?.src;

export const imageKey = (ref: ImageRef) => (typeof ref === "string" ? ref : ref.src);

import Image from "next/image";
import { resolveImage, type ImageRef } from "@/content/images";

export function Photo({
  name,
  alt,
  sizes = "100vw",
  className = "",
  priority = false,
  fill = false,
}: {
  /** A bundled photo name or an uploaded image. */
  name: ImageRef;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  fill?: boolean;
}) {
  const img = resolveImage(name);
  if (!img) return null;
  if (fill) {
    return <Image src={img.src} alt={alt} fill sizes={sizes} className={`object-cover ${className}`} priority={priority} />;
  }
  return (
    <Image src={img.src} alt={alt} width={img.width} height={img.height} sizes={sizes} className={className} priority={priority} />
  );
}

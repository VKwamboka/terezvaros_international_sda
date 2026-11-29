import Image from "next/image";
import meta from "@/content/image-meta.json";

type ImageName = keyof typeof meta;

export function Photo({
  name,
  alt,
  sizes = "100vw",
  className = "",
  priority = false,
  fill = false,
}: {
  name: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  fill?: boolean;
}) {
  const info = meta[name as ImageName];
  if (!info) return null;
  const src = `/images/${name}.webp`;
  if (fill) {
    return <Image src={src} alt={alt} fill sizes={sizes} className={`object-cover ${className}`} priority={priority} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={info.width}
      height={info.height}
      sizes={sizes}
      className={className}
      priority={priority}
    />
  );
}

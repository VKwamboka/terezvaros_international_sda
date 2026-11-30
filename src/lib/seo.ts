import type { Metadata } from "next";
import { site, addressOf, type SiteSettings } from "@/content/site";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Search engines may index the site only when this is explicitly "true" (set at launch). */
export const indexingEnabled = process.env.NEXT_PUBLIC_SITE_INDEXING === "true";

export function pageMetadata({
  title,
  description,
  path,
  image = "/images/choir-hall.webp",
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      url: path,
      locale: "en_GB",
      images: [{ url: image, width: 1200, height: 686 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const dayMap: Record<string, string> = {
  Saturday: "https://schema.org/Saturday",
  Friday: "https://schema.org/Friday",
  Sunday: "https://schema.org/Sunday",
};

/** Schema.org Church with confirmed details only. */
export function churchJsonLd(settings: SiteSettings = site) {
  const site = settings;
  return {
    "@context": "https://schema.org",
    "@type": "Church",
    "@id": `${siteUrl}/#church`,
    name: site.name,
    description: site.tagline,
    url: siteUrl,
    email: site.email,
    ...(site.phone ? { telephone: site.phone } : {}),
    image: `${siteUrl}/images/choir-hall.webp`,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      postalCode: site.address.postalCode,
      addressLocality: site.address.city,
      addressCountry: site.address.countryCode,
    },
    ...(site.geo
      ? { geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng } }
      : {}),
    openingHoursSpecification: site.services.map((s) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: dayMap[s.day],
      opens: s.start,
      closes: s.end,
    })),
    sameAs: site.social.map((s) => s.url),
    knowsLanguage: "en",
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressOf(site))}`,
  };
}

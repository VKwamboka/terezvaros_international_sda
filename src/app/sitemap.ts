import type { MetadataRoute } from "next";
import { getEvents, getPosts, getProgrammes } from "@/lib/content";
import { siteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, posts, programmes] = await Promise.all([getEvents(), getPosts(), getProgrammes()]);
  const pages = [
    "",
    "/visit",
    "/about",
    "/sabbath",
    "/events",
    "/sermons",
    "/blog",
    "/verse",
    "/ministries",
    "/gallery",
    "/testimonies",
    "/join",
    "/contact",
    "/prayer",
    "/privacy",
  ];
  return [
    ...pages.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...events.map((e) => ({ url: `${siteUrl}/events/${e.slug}`, changeFrequency: "weekly" as const })),
    ...posts.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, lastModified: p.date })),
    ...programmes.map((p) => ({ url: `${siteUrl}/sabbath/${p.date}`, lastModified: p.date })),
  ];
}

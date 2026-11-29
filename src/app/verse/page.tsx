import Link from "next/link";
import { getTodaysVerse } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui";
import { VerseFeature } from "@/components/Verse";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Bible verse of the day",
  description: "A Bible verse for every day, chosen by Terézváros International SDA Church in Budapest.",
  path: "/verse",
});

export default async function VersePage() {
  const verse = await getTodaysVerse();
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-navy-950 py-40">
      <div className="absolute inset-0 -z-10">
        <Photo name="park-circle" alt="" fill priority sizes="100vw" className="photo-grade object-[50%_65%] opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-950/65 to-navy-950/95" />
      </div>
      <Container className="hero-rise text-center">
        {verse ? (
          <VerseFeature verse={verse} headingLevel="h1" centered />
        ) : (
          <h1 className="text-4xl text-white">Today&apos;s verse will appear here soon.</h1>
        )}
        <p className="mt-14">
          <Link href="/verse/archive" className="link-underline text-[0.9375rem] font-semibold text-white">
            Earlier verses
          </Link>
        </p>
      </Container>
    </section>
  );
}

import { getAlbums, getSiteSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";
import { GalleryGrid } from "@/components/Gallery";

export const metadata = pageMetadata({
  title: "Photos",
  description: "Photos from Sabbath worship, choir, shared lunches and outings at Terézváros International SDA Church, Budapest.",
  path: "/gallery",
  image: "/images/park-circle.webp",
});

export default async function GalleryPage() {
  const [albums, site] = await Promise.all([getAlbums(), getSiteSettings()]);
  return (
    <>
      <PageIntro
        title="Photos"
        lead="Sabbaths in the hall, the choir, shared meals and days out together."
        image="park-circle"
        imagePosition="object-[50%_65%]"
      />
      {albums.map((album, i) => (
        <section key={album.slug} aria-labelledby={album.slug} className={`py-20 sm:py-28 ${i % 2 ? "bg-stone/50" : ""}`}>
          <Container>
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <h2 id={album.slug} className="text-[2.6rem] font-medium sm:text-[3.6rem]">
                {album.title}
              </h2>
              <p className="text-[0.9375rem] text-muted lining-nums">{album.photos.length} photos. Select one to view it larger.</p>
            </div>
            <GalleryGrid photos={album.photos} />
          </Container>
        </section>
      ))}
      <Container className="pb-20">
        <p className="max-w-2xl border-t border-line pt-8 text-[0.9375rem] text-muted">
          Photos are taken at church events. If you appear in one and would like it removed, write to{" "}
          <a href={`mailto:${site.email}?subject=Photo%20removal%20request`} className="link-underline text-navy-800">
            {site.email}
          </a>{" "}
          and we will take it down.
        </p>
      </Container>
    </>
  );
}

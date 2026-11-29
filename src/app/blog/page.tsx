import Link from "next/link";
import { getPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro, SampleNote } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { formatDay } from "@/lib/dates";

export const metadata = pageMetadata({
  title: "News and reflections",
  description:
    "Church news, devotionals, Bible study articles and community stories from Terézváros International SDA Church, Budapest.",
  path: "/blog",
});

const categories = ["Church news", "Devotionals", "Bible study", "Community stories", "Mission", "Youth and students"];

export default async function BlogPage() {
  const posts = await getPosts();
  const [lead, ...rest] = posts;

  return (
    <>
      <PageIntro
        title="News and reflections"
        lead="Announcements, devotionals, Bible studies and stories from our members, including students and young people."
        image="picnic"
        imagePosition="object-[50%_40%]"
      />

      <section className="py-20 sm:py-28">
        <Container>
          <ul aria-label="Topics we write about" className="mb-14 flex flex-wrap gap-x-7 gap-y-2 border-b border-line pb-5 text-[0.9375rem] text-muted">
            {categories.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>

          {lead ? (
            <article className="reveal">
              <Link href={`/blog/${lead.slug}`} className="group relative isolate block no-underline">
                <div className="relative aspect-[4/5] overflow-hidden sm:aspect-[21/10]">
                  <Photo name={lead.image} alt="" fill priority sizes="100vw" className="photo-grade transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
                </div>
                <div className="relative mx-4 -mt-28 max-w-2xl bg-paper p-8 shadow-[0_40px_80px_-40px_rgba(10,20,38,0.55)] sm:mx-12 sm:-mt-40 sm:p-12">
                  <p className="text-sm tracking-[0.02em] text-gold-700 lining-nums">
                    {lead.category}, {formatDay(lead.date, { weekday: undefined })}
                  </p>
                  <h2 className="mt-3 text-[2.4rem] font-medium sm:text-[3.4rem]">{lead.title}</h2>
                  <p className="mt-4 text-lg text-muted">{lead.excerpt}</p>
                  <p className="mt-6 text-[0.9375rem] font-semibold text-navy-800">
                    <span className="link-grow">Read the article</span>
                  </p>
                  {lead.isSample ? <SampleNote>Sample article</SampleNote> : null}
                </div>
              </Link>
            </article>
          ) : (
            <p className="text-muted">The first articles are on their way.</p>
          )}

          {rest.length ? (
            <ul className="mt-24 grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <li key={post.slug} className="reveal">
                  <Link href={`/blog/${post.slug}`} className="group block no-underline">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Photo name={post.image} alt="" fill sizes="(min-width:1024px) 30vw, (min-width:768px) 45vw, 100vw" className="photo-grade transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
                    </div>
                    <p className="mt-5 text-sm text-gold-700 lining-nums">
                      {post.category}, {formatDay(post.date, { weekday: undefined })}
                    </p>
                    <h2 className="mt-2 text-[1.9rem] font-medium">{post.title}</h2>
                    <p className="mt-2 text-muted">{post.excerpt}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </Container>
      </section>
    </>
  );
}

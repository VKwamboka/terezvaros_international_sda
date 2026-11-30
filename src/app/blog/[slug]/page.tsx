import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPost, getPosts } from "@/lib/content";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { site } from "@/content/site";
import { imagePath } from "@/content/images";
import { Container, Breadcrumbs, JsonLd, SampleNote } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { formatDay } from "@/lib/dates";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const base = pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: imagePath(post.image),
  });
  return { ...base, openGraph: { ...base.openGraph, type: "article", publishedTime: post.date, authors: [post.author] } };
}

async function PostPageContent({ params }: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.date,
          image: [((p) => (p.startsWith("http") ? p : `${siteUrl}${p}`))(imagePath(post.image) ?? "/images/park-circle.webp")],
          author: { "@type": "Organization", name: post.author },
          publisher: { "@type": "Organization", name: site.name },
          mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
        }}
      />
      <article className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/blog", label: "News" }, { label: post.title }]} />
          <p className="text-[0.9375rem] text-muted">
            {post.category}, {formatDay(post.date, { weekday: undefined })}, by {post.author}
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl">{post.title}</h1>
          {post.isSample ? <SampleNote>Sample article: replace or edit from the dashboard</SampleNote> : null}
        </Container>
        <Container className="mt-10 max-w-5xl">
          <Photo name={post.image} alt="" sizes="(min-width:1024px) 64rem, 100vw" priority className="h-auto w-full rounded-sm" />
        </Container>
        <Container className="mt-10 max-w-3xl">
          <div className="prose-church">
            {post.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-4 border-t border-line pt-6 text-[0.9375rem]">
            <span className="text-muted">Share:</span>
            <a
              className="link-underline font-semibold text-navy-800"
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${siteUrl}/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
            <a
              className="link-underline font-semibold text-navy-800"
              href={`https://wa.me/?text=${encodeURIComponent(`${post.title} ${siteUrl}/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </div>
        </Container>
      </article>
    </>
  );
}

/**
 * Pages listed by generateStaticParams are prerendered in full. Anything
 * published after the last build gets the page shell straight away while
 * its content renders, and is cached for the next visitor.
 */
export default function PostPage(props: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <PostPageContent params={props.params} />
    </Suspense>
  );
}

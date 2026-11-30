import { getTestimonies } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";
import { TestimonyForm } from "@/components/forms";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Testimonies",
  description: "Stories of faith from members of Terézváros International SDA Church in Budapest.",
  path: "/testimonies",
});

export default async function TestimoniesPage() {
  const testimonies = await getTestimonies();
  const [first, ...rest] = testimonies;
  return (
    <>
      <PageIntro
        title="Testimonies"
        lead="Stories from members about what God has done in their lives, in their own words."
        image="cake-celebration"
        imagePosition="object-[50%_35%]"
      />

      {/* How published testimonies will read: a large pull quote and the storyteller's name */}
      <section className="py-24 sm:py-32">
        <Container className="grid items-center gap-16 lg:grid-cols-12">
          <div className="reveal-image relative aspect-[4/5] overflow-hidden lg:col-span-5">
            <Photo name="women-terrace" alt="Women of the church together on a sunny terrace" fill sizes="(min-width:1024px) 40vw, 100vw" className="photo-grade object-[35%_50%]" />
          </div>
          <div className="reveal lg:col-span-6 lg:col-start-7">
            <span aria-hidden="true" className="block font-display text-[8rem] leading-[0.6] text-gold-500">
              “
            </span>
            {first ? (
              <figure>
                <blockquote className="mt-2 font-display text-[1.9rem] leading-[1.25] font-medium whitespace-pre-line text-navy-800 italic sm:text-[2.4rem]">
                  {first.body}
                </blockquote>
                <figcaption className="mt-8 text-lg text-muted">{first.name ?? "A member of the church"}</figcaption>
              </figure>
            ) : (
              <>
                <p className="mt-2 font-display text-[2.2rem] leading-[1.2] font-medium text-navy-800 italic sm:text-[2.9rem]">
                  Every story told here is read by the church first, and published only with the storyteller&apos;s permission.
                </p>
                <p className="mt-8 max-w-lg text-lg text-muted">
                  No testimonies have been published yet. Yours could be the first: how you came to faith, an answered prayer,
                  or what this church family has meant to you in Budapest.
                </p>
              </>
            )}
          </div>
        </Container>
      </section>

      {rest.length ? (
        <section aria-label="More testimonies" className="pb-24 sm:pb-32">
          <Container>
            <ul className="grid gap-x-16 gap-y-14 border-t border-line pt-14 md:grid-cols-2">
              {rest.map((t) => (
                <li key={t.id} className="reveal">
                  <figure>
                    <blockquote className="font-display text-[1.5rem] leading-snug whitespace-pre-line text-navy-800 italic">{t.body}</blockquote>
                    <figcaption className="mt-4 text-muted">{t.name ?? "A member of the church"}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <section aria-labelledby="share" className="bg-stone/60 py-24 sm:py-28">
        <Container className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="kicker">Share yours</p>
            <h2 id="share" className="mt-2 text-[2.6rem] font-medium sm:text-[3.2rem]">
              Tell your story
            </h2>
            <p className="mt-4 text-muted">
              Write it in your own words. The communications team may correct typos but won&apos;t change what you say, and
              you choose how your name appears.
            </p>
          </div>
          <div className="bg-white p-8 shadow-[0_40px_80px_-50px_rgba(10,20,38,0.5)] sm:p-12 lg:col-span-7 lg:col-start-6">
            <TestimonyForm />
          </div>
        </Container>
      </section>
    </>
  );
}

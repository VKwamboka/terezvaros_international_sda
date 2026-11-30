import { getFaqs, getSiteSettings } from "@/lib/content";
import { churchJsonLd, pageMetadata } from "@/lib/seo";
import { Container, PageIntro, JsonLd } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { MapEmbed } from "@/components/MapEmbed";
import { FollowUpForm } from "@/components/forms";
import { addressOf, mapsEmbedOf, mapsLinkOf } from "@/content/site";

export const metadata = pageMetadata({
  title: "Plan your visit",
  description:
    "Visiting an English-speaking church in Budapest? Sabbath worship every Saturday from 09:00 at Székely Bertalan u. 13, 1062 Budapest. Here is what to expect.",
  path: "/visit",
  image: "/images/hall-organ-singing.webp",
});

export default async function VisitPage() {
  const [site, faqs] = await Promise.all([getSiteSettings(), getFaqs()]);

  return (
    <>
      <JsonLd data={churchJsonLd(site)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <PageIntro image="hall-organ-singing" kicker="Welcome"
        title="Plan your visit"
        lead="First time at an Adventist church, or new to Budapest? Here is what to expect on a Saturday, and how to find us."
      />

      <section className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl">When we meet</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {site.services.map((s) => (
                <li key={s.label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4">
                  <span className="font-semibold text-navy-800">{s.label}</span>
                  <span className="tabular-nums lining-nums">
                    {s.day}, {s.start}–{s.end}
                  </span>
                </li>
              ))}
              <li className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4">
                <span className="font-semibold text-navy-800">Vespers, online</span>
                <span className="tabular-nums lining-nums">Friday, 19:00–20:00</span>
              </li>
            </ul>
            <p className="mt-5 text-muted">
              Everything happens in {site.language}. The Sabbath runs from Friday sunset to Saturday sunset, which is why we
              worship on Saturday.
            </p>

            <h2 className="mt-14 text-3xl">What to expect</h2>
            <div className="prose-church mt-5">
              <p>
                The morning opens with a devotion and the church at study, when everyone looks at the week&apos;s Bible
                lesson together. After a short break there is hymn singing and prayer.
              </p>
              <p>
                The divine service starts at 11:00, with hymns, prayer, a children&apos;s story and a sermon. Lunch
                follows from 12:00, and the afternoon programme runs from 14:00.
              </p>
              <p>You are welcome to come for the whole day or just part of it.</p>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm">
              <Photo
                name="hall-organ-singing"
                alt="The worship hall: a group singing at the front, the pastors seated behind them and the organ above"
                fill
                sizes="(min-width:1024px) 40vw, 100vw"
              />
            </div>
            <p className="mt-3 text-sm text-muted">The worship hall at Székely Bertalan utca 13.</p>
          </div>
        </Container>
      </section>

      <section aria-labelledby="find-us" className="border-t border-line bg-white py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="find-us" className="text-3xl">
              How to find us
            </h2>
            <address className="mt-5 text-lg not-italic leading-relaxed">{addressOf(site)}</address>
            <p className="mt-4 text-muted">
              Google Maps shows the best public transport route from wherever you are.
            </p>
          </div>
          <div className="overflow-hidden rounded-sm lg:col-span-8">
            <MapEmbed embedUrl={mapsEmbedOf(site)} linkUrl={mapsLinkOf(site)} address={addressOf(site)} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="faq" className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 id="faq" className="text-3xl">
              Questions visitors ask
            </h2>
            <div className="mt-6 divide-y divide-line border-y border-line">
              {faqs.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-serif text-xl font-semibold text-navy-800">
                    {f.q}
                    <span aria-hidden="true" className="text-2xl font-normal text-gold-700 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-prose text-ink/85">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          {site.giving ? (
            <aside className="lg:col-span-4 lg:col-start-9">
              <div className="rounded-sm border border-line bg-white p-6">
                <h2 className="text-xl">Tithes and offerings</h2>
                <p className="mt-2 text-[0.9375rem] text-muted">For bank transfers to the church:</p>
                <dl className="mt-4 space-y-3 text-[0.9375rem]">
                  <div>
                    <dt className="text-muted">Account holder</dt>
                    <dd className="font-semibold">{site.giving.accountHolder}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Account number</dt>
                    <dd className="font-semibold tabular-nums lining-nums">{site.giving.accountNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Bank</dt>
                    <dd className="font-semibold">{site.giving.bank}</dd>
                  </div>
                </dl>
              </div>
            </aside>
          ) : null}
        </Container>
      </section>

      <section aria-labelledby="followup" className="border-t border-line bg-oak/60 py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="followup" className="text-3xl">
              Would you like someone to get in touch?
            </h2>
            <p className="mt-4 text-muted">
              Leave your details and a member of the church will contact you before your visit, or after it.
            </p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <FollowUpForm />
          </div>
        </Container>
      </section>
    </>
  );
}

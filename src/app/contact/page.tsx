import { getSiteSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro, Tbc } from "@/components/ui";
import { ContactForm } from "@/components/forms";
import { MapEmbed } from "@/components/MapEmbed";
import { addressOf, mapsEmbedOf, mapsLinkOf } from "@/content/site";

export const metadata = pageMetadata({
  title: "Contact us",
  description:
    "Contact Terézváros International SDA Church at Székely Bertalan u. 13, 1062 Budapest, or by email at terezvarosinternational@gmail.com.",
  path: "/contact",
});

export default async function ContactPage() {
  const site = await getSiteSettings();
  return (
    <>
      <PageIntro image="women-terrace" title="Contact us" lead="Write to us, find us, or follow the church online." />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <dl className="space-y-6">
              <div>
                <dt className="text-sm text-muted">Address</dt>
                <dd className="mt-1 text-lg">
                  <a href={mapsLinkOf(site)} target="_blank" rel="noopener noreferrer" className="link-underline">
                    {addressOf(site)}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Email</dt>
                <dd className="mt-1 text-lg">
                  <a href={`mailto:${site.email}`} className="link-underline break-all">
                    {site.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Phone and WhatsApp</dt>
                <dd className="mt-1 text-lg">
                  {site.whatsapp ? (
                    <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`} className="link-underline">
                      Message us on WhatsApp
                    </a>
                  ) : (
                    <Tbc>Official church number to be supplied</Tbc>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Social media</dt>
                <dd className="mt-1 flex gap-5 text-lg">
                  {site.social.map((s) => (
                    <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline">
                      {s.label}
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
            <div className="mt-10 overflow-hidden rounded-sm">
              <MapEmbed embedUrl={mapsEmbedOf(site)} linkUrl={mapsLinkOf(site)} address={addressOf(site)} />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 className="text-2xl">Send a message</h2>
            <p className="mt-2 mb-8 text-muted">Messages go to the church inbox, and the communications team replies.</p>
            <ContactForm />
          </div>
        </Container>
      </section>
    </>
  );
}

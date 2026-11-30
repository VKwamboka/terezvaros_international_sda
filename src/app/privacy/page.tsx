import { getSiteSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";

export const metadata = pageMetadata({
  title: "Privacy notice",
  description: "How Terézváros International SDA Church collects, uses and protects personal data under the GDPR.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const site = await getSiteSettings();
  return (
    <>
      <PageIntro image="hall-evening"
        title="Privacy notice"
        lead="Draft for the church's review. It describes what the website collects, why, who can see it, and how long it is kept."
      />
      <section className="py-16">
        <Container>
          <div className="prose-church">
            <h2>Who is responsible</h2>
            <p>
              {site.name} ({site.address.street}, {site.address.postalCode} {site.address.city}) is responsible for personal
              data collected through this website. Contact: <a href={`mailto:${site.email}`}>{site.email}</a>.
            </p>

            <h2>What we collect and why</h2>
            <p>
              We collect only what each form needs: your contact details and the information you choose to share. Joining our
              community, asking for a visit follow-up, sending a prayer request, sharing a testimony and subscribing to the
              newsletter are separate choices, each with its own consent. Signing up for one never signs you up for another.
            </p>
            <p>
              Because a link with a church can reveal religious belief, and a prayer request can mention health, we treat this
              information as sensitive: it is stored in the European Union and only the church&apos;s website administrators
              can see it.
            </p>

            <h2>How long we keep it</h2>
            <p>
              Prayer requests: 90 days after they are closed. Contact messages: 12 months. Visitor follow-ups: 12 months after
              the last contact. Community registrations: while you are in touch with the church, reviewed every two years.
              Newsletter: until you unsubscribe.
            </p>

            <h2>Cookies</h2>
            <p>
              The website does not use analytics or advertising cookies. Google Maps and embedded videos load only after you
              click to show them, because those services may set their own cookies. The staff dashboard sets one essential
              cookie to keep church staff signed in; visitors never receive it.
            </p>

            <h2>Services we use</h2>
            <p>
              Our website hosting and database providers (EU region), Resend (email) and Cloudflare Turnstile (spam
              protection) process data on our behalf under data processing agreements.
            </p>

            <h2>Your rights</h2>
            <p>
              You can ask to see, correct or delete your data, or withdraw consent, at any time by writing to{" "}
              <a href={`mailto:${site.email}`}>{site.email}</a>. We reply within 30 days. You can also complain to the
              Hungarian data protection authority (NAIH).
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}

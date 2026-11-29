import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";
import { PrayerForm } from "@/components/forms";

export const metadata = pageMetadata({
  title: "Send a prayer request",
  description: "Send a private prayer request to Terézváros International SDA Church in Budapest.",
  path: "/prayer",
});

export default function PrayerPage() {
  return (
    <>
      <PageIntro image="choir-room"
        title="Send a prayer request"
        lead="Whatever you are carrying, you don't have to carry it alone. Requests are private and never published."
      />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <PrayerForm />
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <blockquote className="border-l-2 border-gold-500 pl-5">
              <p className="font-serif text-xl italic leading-relaxed text-navy-800">
                “Casting all your care upon him; for he careth for you.”
              </p>
              <footer className="mt-2 text-sm text-muted">1 Peter 5:7, King James Version</footer>
            </blockquote>
            <h2 className="mt-10 text-xl">Who sees your request</h2>
            <p className="mt-2 text-[0.9375rem] text-muted">
              Only the church&apos;s website administrators. If you tick the box, the prayer team prays for it together.
              Requests are deleted 90 days after they are closed.
            </p>
          </aside>
        </Container>
      </section>
    </>
  );
}

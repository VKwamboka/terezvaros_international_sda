import { getMinistries } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro, ButtonLink, Tbc } from "@/components/ui";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Ministries and community",
  description:
    "Children's Ministries, Ambassadors, Adventist Women's and Men's Ministries at Terézváros International SDA Church, Budapest.",
  path: "/ministries",
});

export default async function MinistriesPage() {
  const ministries = await getMinistries();
  return (
    <>
      <PageIntro image="sabbath-school"
        title="Ministries and community"
        lead="Ways to belong, serve and grow during the week, not only on Saturday."
      />
      <section className="py-16 sm:py-20">
        <Container>
          <ul className="space-y-16">
            {ministries.map((m, i) => (
              <li key={m.slug} id={m.slug} className="grid items-center gap-8 md:grid-cols-12">
                {m.image ? (
                  <div className={`relative aspect-[4/3] overflow-hidden rounded-sm md:col-span-5 ${i % 2 ? "md:order-2 md:col-start-8" : ""}`}>
                    <Photo name={m.image} alt="" fill sizes="(min-width:768px) 40vw, 100vw" />
                  </div>
                ) : null}
                <div className={`md:col-span-6 ${i % 2 ? "md:order-1" : "md:col-start-7"}`}>
                  <h2 className="text-3xl">{m.name}</h2>
                  <p className="mt-4 text-lg leading-relaxed text-ink/85">{m.summary}</p>
                  <p className="mt-4 text-[0.9375rem] text-muted">
                    <Tbc>Meeting times and contact person to be confirmed</Tbc>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-20 border-t border-line pt-10">
            <h2 className="text-2xl">Want to get involved?</h2>
            <p className="mt-3 max-w-xl text-muted">
              Tell us which ministries interest you when you join our community, and a leader will get in touch.
            </p>
            <div className="mt-6">
              <ButtonLink href="/join">Join our community</ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

import { getBeliefs, getLeaders, getMinistries } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro, Tbc, TextLink } from "@/components/ui";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "About us",
  description:
    "Terézváros International is an English-speaking Seventh-day Adventist church in Budapest, part of the worldwide Adventist Church. Our beliefs, community and leaders.",
  path: "/about",
  image: "/images/community-group.webp",
});

export default async function AboutPage() {
  const [beliefs, leaders, ministries] = await Promise.all([getBeliefs(), getLeaders(), getMinistries()]);

  return (
    <>
      <PageIntro image="community-group"
        title="About us"
        lead="An English-speaking Seventh-day Adventist church in Budapest, and a home for people who arrived here from all over the world."
      />

      <section className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl">Who we are</h2>
            <div className="prose-church mt-5">
              <p>
                Our members are students at Budapest&apos;s universities, working professionals and families from many
                countries. English is the language we share, and Sabbath is when we come together as one church family.
              </p>
              <p>
                <Tbc>Church history: when and how the international congregation started, to be supplied by the church</Tbc>
              </p>
            </div>
            <h2 className="mt-14 text-3xl">Mission and vision</h2>
            <div className="prose-church mt-5">
              <p>
                <Tbc>Mission statement to be supplied by the church</Tbc>
              </p>
              <p>
                <Tbc>Vision statement to be supplied by the church</Tbc>
              </p>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <div className="relative aspect-[16/9] overflow-hidden rounded-sm lg:mt-2">
              <Photo name="community-group" alt="Church members standing and kneeling together for a group photo" fill sizes="(min-width:1024px) 40vw, 100vw" />
            </div>
            <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-sm">
              <Photo name="cake-leaders" alt="Five members from different countries cutting a cake that reads One Family Church" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-[50%_60%]" />
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="beliefs" className="border-t border-line bg-white py-16 sm:py-20">
        <Container>
          <div className="max-w-2xl">
            <h2 id="beliefs" className="text-3xl">
              What we believe
            </h2>
            <p className="mt-4 text-muted">
              We share the beliefs of the worldwide Seventh-day Adventist Church. Here they are in brief; the full
              statement of 28 fundamental beliefs is on the church&apos;s official website.
            </p>
          </div>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {beliefs.map((b) => (
              <div key={b.title} className="border-t-2 border-gold-500 pt-4">
                <dt className="font-serif text-xl font-semibold text-navy-800">{b.title}</dt>
                <dd className="mt-2 text-ink/85">{b.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10">
            <a
              href="https://www.adventist.org/beliefs/"
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline text-[0.9375rem] font-semibold text-navy-800"
            >
              Read the 28 fundamental beliefs on adventist.org
            </a>
          </p>
        </Container>
      </section>

      <section aria-labelledby="church" className="py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 id="church" className="text-3xl">
              Part of a worldwide church
            </h2>
            <div className="prose-church mt-5">
              <p>
                The Seventh-day Adventist Church is a Protestant church present in almost every country. In Hungary it is
                known as the Hetednapi Adventista Egyház, and Terézváros International is one of its congregations.
              </p>
              <p>
                Wherever our members came from, they will find the same Sabbath and study the same weekly Bible lesson as
                Adventists at home.
              </p>
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="text-3xl">Leadership</h2>
            {leaders.length ? (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {leaders.map((l) => (
                  <li key={l.name} className="flex justify-between py-3">
                    <span className="font-semibold">{l.name}</span>
                    <span className="text-muted">{l.group}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-muted">
                <Tbc>Pastors, elders and other leaders appear here once each person agrees to be listed</Tbc>
              </p>
            )}
            <h3 className="mt-10 text-xl">Ministries</h3>
            <ul className="mt-3 space-y-1.5">
              {ministries.map((m) => (
                <li key={m.slug}>{m.name}</li>
              ))}
            </ul>
            <div className="mt-5">
              <TextLink href="/ministries">About our ministries</TextLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

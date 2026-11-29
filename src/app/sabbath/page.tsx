import Link from "next/link";
import { getProgrammes, getToday } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro, SampleNote, ButtonLink } from "@/components/ui";
import { ProgrammeSections } from "@/components/Programme";
import { formatDay } from "@/lib/dates";

export const metadata = pageMetadata({
  title: "Weekly Sabbath programme",
  description:
    "The Sabbath programme at Terézváros International SDA Church, Budapest: devotion, church at study, divine service and afternoon programme, every Saturday.",
  path: "/sabbath",
});

export default async function SabbathPage() {
  const [programmes, today] = await Promise.all([getProgrammes(), getToday()]);
  const [latest, ...older] = programmes;

  return (
    <>
      <PageIntro image="choir-hall"
        title="Sabbath programme"
        lead="Each Saturday's programme, published by the communications team during the week. Older programmes stay in the archive."
      />
      {latest ? (
        <section className="bg-stone/60 py-20 sm:py-28">
          <Container>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="script text-[2.3rem] text-gold-700">{latest.date >= today ? "This Sabbath" : "Latest programme"}</p>
                <h2 className="mt-1 text-[2.6rem] font-medium sm:text-[3.6rem]">{formatDay(latest.date)}</h2>
                <p className="mt-3 text-lg text-muted">
                  <span className="font-serif italic text-ink">{latest.sermonTitle}</span>, {latest.preacher}. Key verse{" "}
                  {latest.keyVerse}.
                </p>
                {latest.isSample ? <SampleNote>Sample transcribed from the 29 August 2026 bulletin</SampleNote> : null}
              </div>
              <ButtonLink href={`/sabbath/${latest.date}`}>Open full programme</ButtonLink>
            </div>
            <div className="reveal bg-white p-2 shadow-[0_50px_100px_-60px_rgba(10,20,38,0.55)]">
              <div className="border border-gold-500/70 px-6 py-10 sm:px-12 sm:py-14">
                <ProgrammeSections programme={latest} />
              </div>
            </div>
          </Container>
        </section>
      ) : (
        <Container className="py-16">
          <p className="text-muted">This week&apos;s programme will be published here before Saturday.</p>
        </Container>
      )}

      <section aria-labelledby="archive" className="border-t border-line bg-white py-16">
        <Container>
          <h2 id="archive" className="text-2xl">
            Archive
          </h2>
          {older.length ? (
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {older.map((p) => (
                <li key={p.date}>
                  <Link href={`/sabbath/${p.date}`} className="flex flex-wrap justify-between gap-4 py-4 no-underline hover:text-navy-600">
                    <span className="font-semibold">{formatDay(p.date)}</span>
                    <span className="text-muted">{p.sermonTitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-muted">Past programmes will be listed here as new ones are published.</p>
          )}
        </Container>
      </section>
    </>
  );
}

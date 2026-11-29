import { getToday, getVerses } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { translationNotice } from "@/content/library";
import { Container, PageIntro } from "@/components/ui";
import { addDays, formatDay } from "@/lib/dates";

export const metadata = pageMetadata({
  title: "Earlier Bible verses",
  description: "Bible verses of the day from Terézváros International SDA Church, Budapest.",
  path: "/verse/archive",
});

export default async function VerseArchivePage() {
  const [verses, today] = await Promise.all([getVerses(), getToday()]);
  // NKJV text is shown for 90 days only, keeping the site well under the publisher's 500-verse limit.
  const cutoff = addDays(today, -90);
  const translations = [...new Set(verses.map((v) => v.translation))];

  return (
    <>
      <PageIntro image="park-circle" title="Earlier verses" lead="Verses from the past 90 days in full. Older ones are listed by reference." />
      <section className="py-16">
        <Container className="max-w-3xl">
          <ol className="divide-y divide-line border-y border-line">
            {verses.map((v) => (
              <li key={v.date} className="py-6">
                <p className="text-sm text-muted">{formatDay(v.date)}</p>
                <p className="mt-1 font-serif text-xl font-semibold text-navy-800">
                  {v.reference} <span className="text-sm font-normal text-muted">({v.translation})</span>
                </p>
                {v.date >= cutoff || v.translation !== "NKJV" ? (
                  <p className="mt-2 font-serif text-lg italic leading-relaxed">“{v.text}”</p>
                ) : null}
              </li>
            ))}
          </ol>
          <div className="mt-8 space-y-1 text-sm text-muted">
            {translations.map((t) => (
              <p key={t}>{translationNotice[t]}</p>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

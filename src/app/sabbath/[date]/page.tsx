import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProgramme, getProgrammes, getSiteSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Container, Breadcrumbs, SampleNote } from "@/components/ui";
import { ProgrammeSections } from "@/components/Programme";
import { PrintButton } from "@/components/PrintButton";
import { formatDay } from "@/lib/dates";

export async function generateStaticParams() {
  const programmes = await getProgrammes();
  return programmes.map((p) => ({ date: p.date }));
}

export async function generateMetadata({ params }: PageProps<"/sabbath/[date]">): Promise<Metadata> {
  const { date } = await params;
  const p = await getProgramme(date);
  if (!p) return {};
  return pageMetadata({
    title: `Sabbath programme, ${formatDay(p.date, { weekday: undefined })}`,
    description: `“${p.sermonTitle}” by ${p.preacher}. Key verse ${p.keyVerse}. Full programme for Sabbath ${formatDay(p.date, { weekday: undefined })}.`,
    path: `/sabbath/${p.date}`,
  });
}

async function ProgrammePageContent({ params }: Pick<PageProps<"/sabbath/[date]">, "params">) {
  const { date } = await params;
  const [p, site] = await Promise.all([getProgramme(date), getSiteSettings()]);
  if (!p) notFound();

  return (
    <article className="py-12 sm:py-16 print:py-0">
      <Container>
        <div className="no-print">
          <Breadcrumbs
            items={[
              { href: "/", label: "Home" },
              { href: "/sabbath", label: "Sabbath programme" },
              { label: formatDay(p.date, { weekday: undefined }) },
            ]}
          />
        </div>

        {/* Bulletin header */}
        <header className="border-b-2 border-gold-500 pb-8">
          <p className="print-only font-serif text-lg font-semibold text-navy-800">{site.name}</p>
          <p className="font-serif text-lg italic text-gold-700">Happy Sabbath</p>
          <h1 className="mt-1 text-4xl sm:text-5xl">{formatDay(p.date)}</h1>
          {p.ministryFocus ? <p className="mt-3 text-lg text-muted">Led by {p.ministryFocus}</p> : null}
          <dl className="mt-8 grid gap-x-10 gap-y-4 sm:grid-cols-4">
            <div>
              <dt className="text-sm text-muted">Sermon</dt>
              <dd className="font-serif text-xl font-semibold text-navy-800">{p.sermonTitle}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Preacher</dt>
              <dd className="text-lg">{p.preacher}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Key verse</dt>
              <dd className="text-lg">{p.keyVerse}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Divine service</dt>
              <dd className="text-lg tabular-nums lining-nums">
                {p.divineService.start}–{p.divineService.end}
              </dd>
            </div>
          </dl>
          <div className="no-print mt-8 flex flex-wrap items-center gap-4">
            <PrintButton />
            {p.isSample ? <SampleNote>Sample transcribed from the 29 August 2026 bulletin</SampleNote> : null}
          </div>
        </header>

        <div className="mt-10">
          <ProgrammeSections programme={p} />
        </div>

        {p.announcements.length ? (
          <section aria-labelledby="announcements" className="mt-14 break-before-page border-t border-line pt-10 print:border-0">
            <h2 id="announcements" className="text-2xl">
              Announcements
            </h2>
            <ol className="mt-5 max-w-3xl list-decimal space-y-3 pl-6 marker:font-semibold marker:text-gold-700">
              {p.announcements.map((a) => (
                <li key={a} className="pl-2">
                  {a}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {site.giving ? (
          <section className="mt-12 max-w-3xl rounded-sm border border-line bg-white p-6 print:p-4">
            <h2 className="text-xl">Tithes and offerings</h2>
            <p className="mt-2 text-[0.9375rem]">
              {site.giving.accountHolder}, account {site.giving.accountNumber}, {site.giving.bank}
            </p>
          </section>
        ) : null}
      </Container>
    </article>
  );
}

/**
 * Pages listed by generateStaticParams are prerendered in full. Anything
 * published after the last build gets the page shell straight away while
 * its content renders, and is cached for the next visitor.
 */
export default function ProgrammePage(props: PageProps<"/sabbath/[date]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <ProgrammePageContent params={props.params} />
    </Suspense>
  );
}

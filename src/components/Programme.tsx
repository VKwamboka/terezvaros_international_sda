import Link from "next/link";
import { sectionLabels, type ProgrammeSection, type SabbathProgramme } from "@/content/programmes";
import { formatDay } from "@/lib/dates";
import { SampleNote } from "./ui";

const order: ProgrammeSection[] = ["early_morning", "divine_service", "afternoon"];

function sectionTime(p: SabbathProgramme, section: ProgrammeSection) {
  if (section === "divine_service") return `${p.divineService.start}–${p.divineService.end}`;
  const items = p.items.filter((i) => i.section === section && i.start);
  if (!items.length) return "";
  return `${items[0].start}–${items.at(-1)?.end ?? ""}`;
}

/** Full programme, laid out in the order of the printed bulletin. */
export function ProgrammeSections({ programme, compact = false }: { programme: SabbathProgramme; compact?: boolean }) {
  return (
    <div className={`grid gap-x-10 gap-y-10 ${compact ? "md:grid-cols-3" : "lg:grid-cols-[1fr_1.25fr_1fr]"}`}>
      {order.map((section) => {
        const items = programme.items.filter((i) => i.section === section);
        const timed = items.some((i) => i.start);
        const shown = compact && section === "divine_service" ? items.filter((i) => i.facilitator || i.detail).slice(0, 6) : items;
        return (
          <section key={section} aria-labelledby={`sec-${section}`} className="break-inside-avoid">
            <div className="flex items-baseline justify-between gap-4 border-b-2 border-navy-800 pb-2">
              <h3 id={`sec-${section}`} className="text-xl">
                {sectionLabels[section]}
              </h3>
              <span className="text-sm font-semibold tabular-nums lining-nums text-muted">{sectionTime(programme, section)}</span>
            </div>
            <ol className="mt-1">
              {shown.map((item, i) => (
                <li
                  key={`${item.activity}-${i}`}
                  className={`grid gap-x-3 border-b border-line py-2.5 text-[0.9375rem] last:border-0 ${timed ? "grid-cols-[4.25rem_1fr]" : "grid-cols-1"}`}
                >
                  {timed ? <span className="tabular-nums lining-nums text-muted">{item.start ?? ""}</span> : null}
                  <span>
                    <span className="font-semibold text-ink">{item.activity}</span>
                    {item.detail ? <span className="block text-muted">{item.detail}</span> : null}
                    {item.facilitator ? <span className="block text-muted">{item.facilitator}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            {compact && shown.length < items.length ? (
              <p className="mt-2 text-sm text-muted">and {items.length - shown.length} more parts of the service</p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

/** The small "printed programme" card used in the home hero. */
export function ProgrammeCard({ programme, isUpcoming }: { programme: SabbathProgramme; isUpcoming: boolean }) {
  return (
    <div className="relative bg-white p-1.5 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)]">
      <div className="border border-gold-500 px-6 py-6 sm:px-7">
        <p className="font-serif text-[0.95rem] italic text-gold-700">
          {isUpcoming ? "This Sabbath" : "Latest programme"}
        </p>
        <p className="mt-1 font-serif text-2xl font-semibold text-navy-800">
          {formatDay(programme.date, { year: undefined })}
        </p>
        <dl className="mt-5 grid grid-cols-[6.25rem_1fr] gap-x-3 gap-y-2.5 text-[0.9375rem]">
          <dt className="text-muted">Sermon</dt>
          <dd className="font-serif text-lg leading-snug text-ink">{programme.sermonTitle}</dd>
          <dt className="text-muted">Preacher</dt>
          <dd>{programme.preacher}</dd>
          <dt className="text-muted">Key verse</dt>
          <dd>{programme.keyVerse}</dd>
          <dt className="text-muted">Divine service</dt>
          <dd className="tabular-nums lining-nums">
            {programme.divineService.start}–{programme.divineService.end}
          </dd>
        </dl>
        <Link
          href={`/sabbath/${programme.date}`}
          className="link-underline mt-6 inline-block text-[0.9375rem] font-semibold text-navy-800"
        >
          Full programme
        </Link>
        {programme.isSample ? <SampleNote>Sample: the 29 August bulletin</SampleNote> : null}
      </div>
    </div>
  );
}

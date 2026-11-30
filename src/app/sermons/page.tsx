import { getSermons, getSiteSettings } from "@/lib/content";
import { dayNumber, monthShort, yearOf } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { Container, PageIntro } from "@/components/ui";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Sermons",
  description:
    "Sermons from Terézváros International SDA Church in Budapest, shared on Facebook and Instagram. Browse by speaker and date.",
  path: "/sermons",
});

function PlayMark({ size = "lg" }: { size?: "lg" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center rounded-full border border-white/70 bg-navy-950/30 text-white backdrop-blur-sm transition-all duration-500 group-hover:scale-105 group-hover:border-gold-300 group-hover:bg-gold-500 group-hover:text-navy-950 ${
        size === "lg" ? "size-24" : "size-16"
      }`}
    >
      <svg viewBox="0 0 16 16" className={size === "lg" ? "ml-1 size-7" : "ml-0.5 size-5"}>
        <path d="M4 2.5l9.5 5.5L4 13.5z" fill="currentColor" />
      </svg>
    </span>
  );
}

export default async function SermonsPage() {
  const [site, sermons] = await Promise.all([getSiteSettings(), getSermons()]);
  const facebook = site.social.find((s) => s.label === "Facebook");
  const instagram = site.social.find((s) => s.label === "Instagram");

  return (
    <>
      <PageIntro
        title="Sermons"
        lead="Sabbath sermons are recorded and shared on the church's Facebook and Instagram pages. From the next recording, each one is listed here with its speaker, date and Bible passage."
        image="hall-evening"
      />

      <section className="py-20 sm:py-28">
        <Container>
          <div className="grid gap-5 lg:grid-cols-12">
            {facebook ? (
              <a
                href={facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group reveal relative isolate flex aspect-[16/10] items-end overflow-hidden p-8 text-white no-underline sm:p-12 lg:col-span-8"
              >
                <Photo name="hall-organ-singing" alt="" fill sizes="(min-width:1024px) 62vw, 100vw" className="photo-grade -z-20 object-[50%_40%] transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]" />
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/95 via-navy-950/40 to-navy-950/10" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <PlayMark />
                </span>
                <span>
                  <span className="kicker kicker-light block">Recent sermons</span>
                  <span className="mt-2 block font-display text-[2.4rem] leading-tight font-medium sm:text-5xl">Watch on Facebook</span>
                  <span className="mt-2 block text-white/75">Recorded Sabbath sermons from Terézváros International.</span>
                </span>
              </a>
            ) : null}
            <div className="grid gap-5 lg:col-span-4">
              {instagram ? (
                <a
                  href={instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group reveal relative isolate flex min-h-[16rem] items-end overflow-hidden p-8 text-white no-underline"
                >
                  <Photo name="choir-room" alt="" fill sizes="(min-width:1024px) 30vw, 100vw" className="photo-grade -z-20 transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]" />
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/95 via-navy-950/45 to-transparent" />
                  <span className="absolute top-8 right-8">
                    <PlayMark size="md" />
                  </span>
                  <span>
                    <span className="kicker kicker-light block">Also shared on</span>
                    <span className="mt-1 block font-display text-[2rem] leading-tight font-medium">Instagram</span>
                  </span>
                </a>
              ) : null}
              {sermons.length ? null : (
                <div className="reveal flex flex-col justify-end border border-line bg-white p-8">
                  <p className="kicker">Coming to this page</p>
                  <p className="mt-3 text-muted">
                    A searchable archive: each sermon with its speaker, date, Bible passage and a link to the recording.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {sermons.length ? (
        <section className="pb-20 sm:pb-28" aria-labelledby="archive">
          <Container>
            <h2 id="archive" className="text-[2.4rem] font-medium sm:text-5xl">
              Sermon archive
            </h2>
            <ul className="mt-10 border-t border-line">
              {sermons.map((s) => {
                const link = s.videoUrl ?? s.audioUrl;
                return (
                  <li key={s.slug} className="grid grid-cols-[4.75rem_1fr] gap-x-6 border-b border-line py-7 sm:grid-cols-[6rem_1fr_auto] sm:items-center">
                    <span className="flex flex-col leading-none">
                      <span className="font-display text-[3.4rem] leading-[0.9] font-medium text-navy-800 tabular-nums lining-nums">{dayNumber(s.date)}</span>
                      <span className="mt-1 text-[0.8125rem] tracking-[0.04em] text-muted">
                        {monthShort(s.date)} {yearOf(s.date)}
                      </span>
                    </span>
                    <span>
                      <span className="block font-display text-[1.75rem] leading-tight font-medium text-navy-800">{s.title}</span>
                      <span className="mt-1.5 block text-[0.9375rem] text-muted">
                        {s.preacher}
                        {s.scripture ? `, ${s.scripture}` : ""}
                        {s.series ? ` (${s.series})` : ""}
                      </span>
                      {s.summary ? <span className="mt-3 block max-w-2xl text-[0.9375rem]">{s.summary}</span> : null}
                    </span>
                    {link ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="col-start-2 mt-4 justify-self-start rounded-full border border-gold-500/50 px-4 py-1.5 text-[0.9375rem] text-gold-700 no-underline hover:bg-gold-300/20 sm:col-start-3 sm:mt-0"
                      >
                        {s.videoUrl ? "Watch" : "Listen"}
                        <span className="sr-only">: {s.title}</span>
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>
      ) : null}
    </>
  );
}

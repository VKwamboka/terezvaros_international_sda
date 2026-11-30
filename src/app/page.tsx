import type { Metadata } from "next";
import Link from "next/link";
import {
  getLatestProgramme,
  getMinistries,
  getPosts,
  getSiteSettings,
  getToday,
  getTodaysVerse,
  getUpcoming,
  getAnnouncements,
} from "@/lib/content";
import { churchJsonLd, pageMetadata } from "@/lib/seo";
import { Container, ButtonLink, TextLink, Tbc, JsonLd } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { HeroSlideshow, type Slide } from "@/components/HeroSlideshow";
import { ProgrammeSections } from "@/components/Programme";
import { EventList } from "@/components/EventList";
import { VerseFeature } from "@/components/Verse";
import { formatDay } from "@/lib/dates";
import { mapsLinkOf } from "@/content/site";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Terézváros International SDA Church | International church in Budapest",
    description:
      "An English-speaking Seventh-day Adventist church in Budapest's 6th district. Sabbath worship every Saturday from 09:00 at Székely Bertalan u. 13. Everyone is welcome.",
    path: "/",
  }),
  title: { absolute: "Terézváros International SDA Church | International church in Budapest" },
};

const heroSlides: Slide[] = [
  { src: "/images/choir-hall.webp", alt: "The congregation singing in the worship hall", position: "object-[62%_40%]" },
  { src: "/images/park-circle.webp", alt: "Members holding hands in a large circle in a park", position: "object-[50%_62%]" },
  { src: "/images/picnic.webp", alt: "Friends from the church on picnic blankets in the park", position: "object-[55%_40%]" },
  { src: "/images/women-terrace.webp", alt: "Women of the church on a sunny terrace", position: "object-[50%_45%]" },
  { src: "/images/hall-organ-singing.webp", alt: "Singing at the front of the hall beneath the organ", position: "object-[50%_42%]" },
];

const sabbathSteps = [
  { time: "09:00", title: "Devotion and study", text: "A short devotion, then the church at study on the week's Bible lesson.", image: "choir-room", alt: "Members singing together in a meeting room" },
  { time: "11:00", title: "Divine service", text: "Hymns, prayer, a children's story and the sermon.", image: "hall-organ-singing", alt: "A group singing at the front of the worship hall" },
  { time: "12:00", title: "Lunch together", text: "Members often share a meal, and visitors are welcome to join.", image: "shared-lunch", alt: "A long table of dishes brought by members" },
  { time: "14:00", title: "Afternoon programme", text: "The afternoon session runs until 16:30.", image: "community-group", alt: "Church members together for a group photo" },
];

export default async function HomePage() {
  const [site, programme, upcoming, verse, posts, today, ministries, announcements] = await Promise.all([
    getSiteSettings(),
    getLatestProgramme(),
    getUpcoming(21),
    getTodaysVerse(),
    getPosts(),
    getToday(),
    getMinistries(),
    getAnnouncements(),
  ]);
  const isUpcoming = programme ? programme.date >= today : false;

  return (
    <>
      <JsonLd data={churchJsonLd(site)} />

      {/* ============ Hero: full-bleed photographs, slowly crossfading ============ */}
      <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] items-end overflow-hidden text-white">
        <HeroSlideshow slides={heroSlides} />
        <Container className="pt-40 pb-28 sm:pb-32">
          <div className="hero-rise max-w-3xl">
            <p className="script text-[2.6rem] text-gold-300 sm:text-[3.4rem]">Welcome home</p>
            <h1 id="hero-title" className="mt-1 text-[3.25rem] leading-[0.98] font-medium text-white sm:text-[5rem] lg:text-[6rem]">
              Sabbath worship in English, in the heart of Budapest
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">
              An international Seventh-day Adventist church of students, families and working people from many countries.
              Join us any Saturday.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/visit" variant="gold">
                Plan your visit
              </ButtonLink>
              <ButtonLink href="/join" variant="light">
                Get involved
              </ButtonLink>
            </div>
            <dl className="mt-14 flex flex-wrap gap-x-12 gap-y-4 text-[0.9375rem]">
              <div>
                <dt className="kicker kicker-light text-[1.15rem]">Every Saturday</dt>
                <dd className="text-white">09:00–12:00 and 14:00–16:30</dd>
              </div>
              <div>
                <dt className="kicker kicker-light text-[1.15rem]">Find us</dt>
                <dd>
                  <a href={mapsLinkOf(site)} target="_blank" rel="noopener noreferrer" className="text-white underline decoration-gold-500/80 underline-offset-[5px] hover:decoration-white">
                    {site.address.street}, {site.address.postalCode} {site.address.city}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>

      {/* ============ This Sabbath strip ============ */}
      {programme ? (
        <div className="border-b border-gold-500/25 bg-navy-900 text-white">
          <Container className="flex flex-col gap-3 py-6 md:flex-row md:items-center md:justify-between">
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="script text-[2rem] text-gold-300">{isUpcoming ? "This Sabbath" : "Latest programme"}</span>
              <span className="font-display text-2xl">“{programme.sermonTitle}”</span>
              <span className="text-white/70">
                {programme.preacher}, {formatDay(programme.date, { year: undefined })}
              </span>
              {programme.isSample ? <span className="rounded-full bg-gold-300/15 px-2.5 py-0.5 text-sm text-gold-300">sample</span> : null}
            </p>
            <Link href={`/sabbath/${programme.date}`} className="link-underline shrink-0 text-[0.9375rem] font-semibold text-white">
              See the programme
            </Link>
          </Container>
        </div>
      ) : null}

      {/* ============ Announcements from the dashboard (only when there are some) ============ */}
      {announcements.length ? (
        <section aria-labelledby="announcements" className="border-b border-line py-16 sm:py-20">
          <Container className="grid gap-10 lg:grid-cols-12">
            <h2 id="announcements" className="text-[2.2rem] font-medium lg:col-span-3 lg:text-[2.6rem]">
              Announcements
            </h2>
            <ul className="divide-y divide-line border-y border-line lg:col-span-9">
              {announcements.slice(0, 4).map((a) => (
                <li key={a.id} className="grid gap-2 py-6 sm:grid-cols-[8rem_1fr] sm:gap-8">
                  <p className="text-[0.9375rem] text-muted tabular-nums lining-nums">
                    {a.pinned ? <span className="font-semibold text-gold-700">Pinned</span> : formatDay(a.date, { weekday: undefined, year: undefined })}
                  </p>
                  <div>
                    <h3 className="font-display text-[1.6rem] leading-tight font-medium text-navy-800">{a.title}</h3>
                    <p className="mt-2 max-w-2xl whitespace-pre-line text-ink/85">{a.body}</p>
                    {a.linkUrl ? (
                      <a href={a.linkUrl} className="link-underline mt-3 inline-block font-semibold text-navy-800" {...(/^https?:/.test(a.linkUrl) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        {a.linkLabel ?? "Read more"}
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {/* ============ Introduction: an editorial statement and photographs ============ */}
      <section aria-labelledby="intro" className="py-24 sm:py-36">
        <Container>
          <h2 id="intro" className="sr-only">
            About the church
          </h2>
          <p className="reveal max-w-5xl font-display text-[2.1rem] leading-[1.18] font-medium text-navy-800 sm:text-[3.1rem]">
            Students, families and working people from many nations, gathered every Sabbath on Székely Bertalan utca to
            worship, study the Bible and share a meal.
          </p>
          <div className="gold-rule mt-14 max-w-xs">
            <span aria-hidden="true" className="size-1.5 rotate-45 bg-gold-500" />
          </div>

          <div className="mt-20 grid gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="relative lg:col-span-7">
              <div className="reveal-image relative aspect-[16/11] overflow-hidden">
                <Photo name="choir-hall" alt="The congregation singing in the worship hall, led by a conductor" fill sizes="(min-width:1024px) 55vw, 100vw" className="photo-grade" />
              </div>
              <div className="reveal-image relative -mt-24 ml-auto aspect-[3/4] w-[42%] overflow-hidden border-[8px] border-paper shadow-[0_40px_80px_-40px_rgba(10,20,38,0.6)] sm:-mt-40 lg:-mr-16">
                <Photo name="sabbath-school" alt="A teacher with children during Sabbath School" fill sizes="(min-width:1024px) 24vw, 42vw" className="photo-grade object-[50%_60%]" />
              </div>
            </div>
            <div className="reveal lg:col-span-4 lg:col-start-9 lg:pt-8">
              <p className="kicker">Who we are</p>
              <div className="prose-church mt-4">
                <p>
                  Terézváros International is an English-speaking Seventh-day Adventist church in Budapest&apos;s 6th
                  district. Many of us came to the city to study or to work.
                </p>
                <p>
                  We keep the seventh-day Sabbath with Bible study, prayer, music and preaching. If you are new to the city,
                  it is a good place to make friends.
                </p>
              </div>
              <div className="mt-8 border-l border-gold-500 pl-5">
                <p className="text-[0.9375rem] font-semibold text-navy-800">Our mission</p>
                <p className="mt-1 text-muted">
                  <Tbc>Mission and vision statement to be supplied by the church</Tbc>
                </p>
              </div>
              <div className="mt-10">
                <ButtonLink href="/about" variant="secondary">
                  About our church
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============ A Saturday with us ============ */}
      <section aria-labelledby="sabbath-day" className="relative isolate overflow-hidden bg-navy-950 py-24 text-white sm:py-32">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_90%_0%,rgba(198,163,91,0.16),transparent_50%)]" />
        <Container>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="script text-[2.5rem] text-gold-300">Happy Sabbath</p>
              <h2 id="sabbath-day" className="mt-1 text-[2.8rem] font-medium text-white sm:text-[4rem]">
                What a Saturday with us looks like
              </h2>
            </div>
            <p className="text-lg text-white/70 lg:col-span-4 lg:col-start-9">
              Come for the whole day or just part of it. Everything happens in English.
            </p>
          </div>
          <div className="relative mt-20">
            <div aria-hidden="true" className="absolute top-[0.45rem] right-0 left-0 hidden h-px bg-gradient-to-r from-gold-500/70 via-gold-500/40 to-transparent lg:block" />
            <ol className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {sabbathSteps.map((step) => (
                <li key={step.time} className="reveal relative">
                  <span aria-hidden="true" className="relative z-10 block size-[0.9rem] rotate-45 border border-gold-500 bg-navy-950" />
                  <p className="mt-5 font-display text-[2.6rem] leading-none font-medium tabular-nums lining-nums text-gold-300">{step.time}</p>
                  <div className="relative mt-6 aspect-[4/3] overflow-hidden lg:aspect-[4/5]">
                    <Photo name={step.image} alt={step.alt} fill sizes="(min-width:1024px) 22vw, (min-width:640px) 45vw, 100vw" className="photo-grade transition-transform duration-[1.2s] ease-out hover:scale-[1.04]" />
                  </div>
                  <h3 className="mt-6 text-[1.75rem] font-medium text-white">{step.title}</h3>
                  <p className="mt-2 text-white/65">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-16">
            <ButtonLink href="/visit" variant="gold">
              Plan your first visit
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* ============ This week's programme, as a printed bulletin ============ */}
      {programme ? (
        <section aria-labelledby="programme" className="bg-stone/60 py-24 sm:py-32">
          <Container>
            <div className="reveal mx-auto max-w-6xl bg-white p-2 shadow-[0_50px_100px_-60px_rgba(10,20,38,0.55)]">
              <div className="border border-gold-500/70 px-6 py-12 sm:px-14 sm:py-16">
                <div className="text-center">
                  <p className="script text-[2.4rem] text-gold-700">{isUpcoming ? "This Sabbath" : "Latest programme"}</p>
                  <h2 id="programme" className="mt-1 text-[2.4rem] font-medium sm:text-[3.4rem]">
                    {formatDay(programme.date)}
                  </h2>
                  <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
                    {programme.ministryFocus ? `Led by ${programme.ministryFocus}. ` : ""}Sermon{" "}
                    <span className="font-display text-[1.35rem] text-ink italic">“{programme.sermonTitle}”</span> by{" "}
                    {programme.preacher}, key verse {programme.keyVerse}.
                  </p>
                  <div className="gold-rule mx-auto mt-10 max-w-sm">
                    <span aria-hidden="true" className="size-1.5 rotate-45 bg-gold-500" />
                  </div>
                </div>
                <div className="mt-12">
                  <ProgrammeSections programme={programme} compact />
                </div>
                <div className="mt-12 text-center">
                  <ButtonLink href={`/sabbath/${programme.date}`}>See the full programme</ButtonLink>
                </div>
              </div>
            </div>
          </Container>
        </section>
      ) : null}

      {/* ============ Coming up ============ */}
      <section aria-labelledby="events" className="py-24 sm:py-32">
        <Container className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="kicker">Calendar</p>
            <h2 id="events" className="mt-2 text-[2.8rem] font-medium sm:text-[4rem]">
              Coming up
            </h2>
            <p className="mt-4 mb-12 max-w-lg text-lg text-muted">
              Sabbath worship every Saturday, and Vespers online each Friday evening to welcome the Sabbath.
            </p>
            <EventList items={upcoming.slice(0, 4)} />
            <div className="mt-10">
              <TextLink href="/events">All events</TextLink>
            </div>
          </div>
          <div className="lg:col-span-4 lg:col-start-9 lg:pt-24">
            <Link href="/events/online-vespers" className="group reveal relative block no-underline">
              <div className="relative">
                <div aria-hidden="true" className="absolute inset-0 translate-x-4 translate-y-4 border border-gold-500/70" />
                <div className="relative overflow-hidden shadow-[0_40px_80px_-40px_rgba(10,20,38,0.7)]">
                  <Photo
                    name="vespers-poster"
                    alt="Vespers poster: Remember Lot's Wife, Luke 17:32, Fridays at 7 pm on Google Meet"
                    sizes="(min-width:1024px) 30vw, 100vw"
                    className="h-auto w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </div>
              <p className="mt-9 font-display text-[1.9rem] font-medium text-navy-800">Friday Vespers, online</p>
              <p className="text-[0.9375rem] text-muted">Every Friday, 19:00–20:00 on Google Meet</p>
            </Link>
          </div>
        </Container>
      </section>

      {/* ============ Verse of the day ============ */}
      {verse ? (
        <section aria-label="Bible verse of the day" className="relative isolate overflow-hidden bg-navy-950 py-32 sm:py-44">
          <div className="absolute inset-0 -z-10">
            <Photo name="park-circle" alt="" fill sizes="100vw" className="photo-grade object-[50%_70%] opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-b from-navy-950/85 via-navy-950/70 to-navy-950/90" />
          </div>
          <Container className="text-center">
            <VerseFeature verse={verse} centered />
            <div className="mt-12">
              <Link href="/verse/archive" className="link-underline text-[0.9375rem] font-semibold text-white">
                Earlier verses
              </Link>
            </div>
          </Container>
        </section>
      ) : null}

      {/* ============ Ministries: staggered editorial columns ============ */}
      <section aria-labelledby="ministries" className="py-24 sm:py-36">
        <Container>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="script text-[2.4rem] text-gold-700">Belong and serve</p>
              <h2 id="ministries" className="mt-1 text-[2.8rem] font-medium sm:text-[4rem]">
                Our ministries
              </h2>
            </div>
            <p className="text-lg text-muted lg:col-span-5 lg:col-start-8">
              Ways to belong, serve and grow during the week, for children, young adults, women and men.
            </p>
          </div>
          <ul className="mt-16 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-4">
            {ministries.map((m, i) => (
              <li key={m.slug} className={`reveal ${i % 2 ? "lg:mt-24" : ""}`}>
                <Link href={`/ministries#${m.slug}`} className="group block no-underline">
                  <div className="relative aspect-[3/4] overflow-hidden">
                    {m.image ? (
                      <Photo name={m.image} alt="" fill sizes="(min-width:1024px) 22vw, (min-width:640px) 45vw, 100vw" className="photo-grade transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05]" />
                    ) : null}
                  </div>
                  <h3 className="mt-6 text-[1.7rem] font-medium">
                    <span className="link-grow [background-size:0%_1px] group-hover:[background-size:100%_1px]">{m.name}</span>
                  </h3>
                  <p className="mt-2 text-[0.9375rem] text-muted">{m.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ Community: a full-width photograph with a text panel ============ */}
      <section aria-labelledby="community" className="relative isolate overflow-hidden">
        <div className="relative h-[34rem] sm:h-[44rem]">
          <Photo name="picnic" alt="Friends from the church relaxing on picnic blankets in a Budapest park" fill sizes="100vw" className="photo-grade object-[50%_40%]" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy-950/50 via-transparent to-transparent" />
        </div>
        <Container className="relative -mt-40 pb-24 sm:-mt-56 sm:pb-32">
          <div className="reveal max-w-xl bg-paper p-8 shadow-[0_50px_100px_-50px_rgba(10,20,38,0.6)] sm:p-12">
            <p className="kicker">Community</p>
            <h2 id="community" className="mt-2 text-[2.6rem] font-medium sm:text-[3.4rem]">
              More than a Saturday service
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/80">
              Shared lunches, picnics in the park, choir practice, and buddy groups that pray for each other through the
              week. Tell us a little about yourself and we will keep you in the loop.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/join">Get involved</ButtonLink>
              <ButtonLink href="/gallery" variant="secondary">
                See the photos
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      {/* ============ News ============ */}
      <section aria-labelledby="news" className="border-t border-line py-24 sm:py-32">
        <Container>
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="kicker">Journal</p>
              <h2 id="news" className="mt-2 text-[2.8rem] font-medium sm:text-[4rem]">
                News and reflections
              </h2>
            </div>
            <TextLink href="/blog">All articles</TextLink>
          </div>
          {posts[0] ? (
            <Link href={`/blog/${posts[0].slug}`} className="group reveal grid items-center gap-10 no-underline lg:grid-cols-12">
              <div className="relative aspect-[16/10] overflow-hidden lg:col-span-7">
                <Photo name={posts[0].image} alt="" fill sizes="(min-width:1024px) 55vw, 100vw" className="photo-grade transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
              </div>
              <div className="lg:col-span-4 lg:col-start-9">
                <p className="text-sm tracking-[0.02em] text-gold-700">
                  {posts[0].category}, {formatDay(posts[0].date, { weekday: undefined })}
                </p>
                <h3 className="mt-3 text-[2.4rem] font-medium">{posts[0].title}</h3>
                <p className="mt-4 text-lg text-muted">{posts[0].excerpt}</p>
                <p className="mt-7 inline-block text-[0.9375rem] font-semibold text-navy-800">
                  <span className="link-grow">Read the article</span>
                </p>
              </div>
            </Link>
          ) : (
            <p className="text-muted">The first articles are on their way.</p>
          )}
        </Container>
      </section>
    </>
  );
}

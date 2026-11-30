import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getEvent, getEvents, getNextOccurrence, getSiteSettings } from "@/lib/content";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { categoryLabels } from "@/content/events";
import { addressOf } from "@/content/site";
import { imagePath } from "@/content/images";
import { Container, Breadcrumbs, JsonLd, ButtonLink, Tbc } from "@/components/ui";
import { Photo } from "@/components/Photo";
import { formatDay } from "@/lib/dates";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function generateStaticParams() {
  const events = await getEvents();
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return {};
  return pageMetadata({
    title: event.title,
    description: event.summary,
    path: `/events/${event.slug}`,
    image: imagePath(event.image),
  });
}

async function EventPageContent({ params }: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  const [next, site] = await Promise.all([getNextOccurrence(slug), getSiteSettings()]);
  const cancelled = event.state === "cancelled";
  const poster = imagePath(event.image);

  const jsonLd = next
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        description: event.summary,
        startDate: next.startIso,
        endDate: next.endIso,
        eventStatus: cancelled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
        eventAttendanceMode:
          event.mode === "online"
            ? "https://schema.org/OnlineEventAttendanceMode"
            : event.mode === "hybrid"
              ? "https://schema.org/MixedEventAttendanceMode"
              : "https://schema.org/OfflineEventAttendanceMode",
        location:
          event.mode === "online"
            ? { "@type": "VirtualLocation", url: event.onlineUrl ?? `${siteUrl}/events/${event.slug}` }
            : {
                "@type": "Place",
                name: site.name,
                address: {
                  "@type": "PostalAddress",
                  streetAddress: site.address.street,
                  postalCode: site.address.postalCode,
                  addressLocality: site.address.city,
                  addressCountry: site.address.countryCode,
                },
              },
        image: poster ? [poster.startsWith("http") ? poster : `${siteUrl}${poster}`] : undefined,
        organizer: { "@type": "Organization", name: site.name, url: siteUrl },
        isAccessibleForFree: true,
      }
    : null;

  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <article className="py-12 sm:py-16">
        <Container>
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/events", label: "Events" }, { label: event.title }]} />
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-semibold text-gold-700">{categoryLabels[event.category]}</p>
              <h1 className="mt-2 text-4xl sm:text-5xl">{event.title}</h1>
              <p className="mt-5 text-lg text-muted">{event.summary}</p>
              {cancelled || event.state === "completed" ? (
                <p role="status" className={`mt-6 rounded-md px-4 py-3 text-[0.9375rem] ${cancelled ? "bg-red-50 text-red-900" : "bg-gold-300/25 text-navy-800"}`}>
                  <strong>{cancelled ? "This event is cancelled." : "This event has taken place."}</strong>
                  {event.stateNote ? ` ${event.stateNote}` : null}
                </p>
              ) : null}

              <dl className="mt-8 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 border-y border-line py-6">
                {event.recurrence ? (
                  <>
                    <dt className="text-muted">When</dt>
                    <dd className="font-semibold">
                      Every {weekdays[event.recurrence.weekday]}, {event.recurrence.start}–{event.recurrence.end}
                    </dd>
                  </>
                ) : event.start ? (
                  <>
                    <dt className="text-muted">When</dt>
                    <dd className="font-semibold">
                      {formatDay(event.start.slice(0, 10))}, {event.start.slice(11, 16)}
                      {event.end ? `–${event.end.slice(11, 16)}` : ""}
                    </dd>
                  </>
                ) : null}
                {next && event.recurrence ? (
                  <>
                    <dt className="text-muted">Next</dt>
                    <dd>{formatDay(next.date)}</dd>
                  </>
                ) : null}
                <dt className="text-muted">Where</dt>
                <dd>
                  {event.mode === "online" ? (
                    event.onlineUrl ? (
                      <a href={event.onlineUrl} className="link-underline font-semibold">
                        Join on Google Meet
                      </a>
                    ) : (
                      <>
                        Online on Google Meet. <Tbc>Public Meet link to be added by the communications team</Tbc>
                      </>
                    )
                  ) : (
                    (event.location ?? addressOf(site))
                  )}
                </dd>
                {event.registration ? (
                  <>
                    <dt className="text-muted">Registration</dt>
                    <dd>
                      {/^https?:\/\//.test(event.registration) ? (
                        <a href={event.registration} target="_blank" rel="noopener noreferrer" className="link-underline font-semibold">
                          Register
                        </a>
                      ) : (
                        event.registration
                      )}
                    </dd>
                  </>
                ) : null}
              </dl>

              <div className="prose-church mt-8">
                {event.description.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              {event.mode !== "online" ? (
                <div className="mt-10">
                  <ButtonLink href="/visit">Plan your visit</ButtonLink>
                </div>
              ) : null}
            </div>
            {event.image ? (
              <div className="lg:col-span-4 lg:col-start-9">
                <Photo
                  name={event.image}
                  alt={
                    typeof event.image !== "string"
                      ? `Poster for ${event.title}`
                      : event.slug === "online-vespers"
                        ? "Poster for an online Vespers evening, topic Remember Lot's Wife"
                        : "The worship hall during a Sabbath service"
                  }
                  sizes="(min-width:1024px) 33vw, 100vw"
                  className="h-auto w-full rounded-sm"
                />
              </div>
            ) : null}
          </div>
        </Container>
      </article>
    </>
  );
}

/**
 * Pages listed by generateStaticParams are prerendered in full. Anything
 * published after the last build gets the page shell straight away while
 * its content renders, and is cached for the next visitor.
 */
export default function EventPage(props: PageProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <EventPageContent params={props.params} />
    </Suspense>
  );
}

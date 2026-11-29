import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getEvent, getEvents, getNextOccurrence } from "@/lib/content";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { categoryLabels } from "@/content/events";
import { fullAddress, site } from "@/content/site";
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
    image: event.image ? `/images/${event.image}.webp` : undefined,
  });
}

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  const next = await getNextOccurrence(slug);

  const jsonLd = next
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        description: event.summary,
        startDate: next.startIso,
        endDate: next.endIso,
        eventStatus: "https://schema.org/EventScheduled",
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
        image: event.image ? [`${siteUrl}/images/${event.image}.webp`] : undefined,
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

              <dl className="mt-8 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 border-y border-line py-6">
                {event.recurrence ? (
                  <>
                    <dt className="text-muted">When</dt>
                    <dd className="font-semibold">
                      Every {weekdays[event.recurrence.weekday]}, {event.recurrence.start}–{event.recurrence.end}
                    </dd>
                  </>
                ) : null}
                {next ? (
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
                    (event.location ?? fullAddress)
                  )}
                </dd>
                {event.registration ? (
                  <>
                    <dt className="text-muted">Registration</dt>
                    <dd>{event.registration}</dd>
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
                  alt={event.slug === "online-vespers" ? "Poster for an online Vespers evening, topic Remember Lot's Wife" : "The worship hall during a Sabbath service"}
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

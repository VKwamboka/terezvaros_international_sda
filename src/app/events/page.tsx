import Link from "next/link";
import { getEvents, getUpcoming } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { categoryLabels } from "@/content/events";
import { Container, PageIntro } from "@/components/ui";
import { EventList } from "@/components/EventList";
import { Photo } from "@/components/Photo";

export const metadata = pageMetadata({
  title: "Events and programmes",
  description:
    "Sabbath worship every Saturday, online Vespers on Friday evenings and other events at Terézváros International SDA Church in Budapest.",
  path: "/events",
});

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function EventsPage() {
  const [upcoming, events] = await Promise.all([getUpcoming(35), getEvents()]);

  return (
    <>
      <PageIntro
        title="Events and programmes"
        lead="Weekly worship, Friday evening Vespers, and special events through the year."
        image="park-circle"
        imagePosition="object-[50%_65%]"
      />

      {/* Regular gatherings: two large image panels */}
      <section aria-labelledby="regular" className="py-20 sm:py-28">
        <Container>
          <p className="kicker">Every week</p>
          <h2 id="regular" className="mt-2 text-[2.6rem] font-medium sm:text-[3.6rem]">
            Regular gatherings
          </h2>
          <ul className="mt-12 grid gap-5 md:grid-cols-2">
            {/* Weekly series only; one-off events appear in the calendar below. */}
            {events.filter((e) => e.recurrence).map((e) => (
              <li key={e.slug} className="reveal">
                <Link href={`/events/${e.slug}`} className="group relative isolate flex aspect-[4/5] items-end overflow-hidden p-8 text-white no-underline sm:aspect-[5/4] sm:p-10">
                  {e.image ? (
                    <Photo name={e.slug === "online-vespers" ? "choir-room" : e.image} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="photo-grade -z-20 object-[50%_30%] transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]" />
                  ) : null}
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/95 via-navy-950/55 to-navy-950/5" />
                  <span>
                    <span className="kicker kicker-light block">
                      {e.recurrence ? `Every ${weekdays[e.recurrence.weekday]}, ${e.recurrence.start}–${e.recurrence.end}` : categoryLabels[e.category]}
                    </span>
                    <span className="mt-2 block font-display text-[2.3rem] leading-tight font-medium sm:text-[2.8rem]">{e.title}</span>
                    <span className="mt-2 block max-w-md text-white/75">{e.summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="calendar" className="bg-navy-950 py-20 text-white sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="kicker kicker-light">Calendar</p>
            <h2 id="calendar" className="mt-2 text-[2.6rem] font-medium text-white sm:text-[3.6rem]">
              The next five weeks
            </h2>
            <p className="mt-4 text-white/65">
              Bible studies, prayer meetings, youth and outreach events will appear here as the church adds them.
            </p>
          </div>
          <div className="lg:col-span-8">
            <EventList items={upcoming} dark />
          </div>
        </Container>
      </section>
    </>
  );
}

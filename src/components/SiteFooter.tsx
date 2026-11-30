import Link from "next/link";
import { getSiteSettings, getToday } from "@/lib/content";
import { addressOf, mapsLinkOf } from "@/content/site";
import { Container, ButtonLink } from "./ui";
import { Wordmark } from "./Brand";
import { NewsletterForm } from "./forms";

const columns = [
  {
    title: "Visit",
    links: [
      { href: "/visit", label: "Plan your visit" },
      { href: "/sabbath", label: "Sabbath programme" },
      { href: "/events", label: "Events" },
      { href: "/about", label: "About us" },
    ],
  },
  {
    title: "Grow",
    links: [
      { href: "/sermons", label: "Sermons" },
      { href: "/verse", label: "Daily Bible verse" },
      { href: "/blog", label: "News and reflections" },
      { href: "/testimonies", label: "Testimonies" },
    ],
  },
  {
    title: "Belong",
    links: [
      { href: "/join", label: "Get involved" },
      { href: "/ministries", label: "Ministries" },
      { href: "/gallery", label: "Photos" },
      { href: "/prayer", label: "Prayer request" },
    ],
  },
];

export async function SiteFooter() {
  const site = await getSiteSettings();
  const year = (await getToday()).slice(0, 4);

  return (
    <footer className="no-print relative isolate overflow-hidden bg-navy-950 text-white/80">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_0%,rgba(198,163,91,0.13),transparent_50%)]" />

      {/* Invitation */}
      <Container className="grid gap-10 border-b border-white/10 py-20 sm:py-24 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="script text-[2.6rem] text-gold-300">All are welcome</p>
          <p className="mt-1 font-display text-[2.8rem] leading-[1.02] font-medium text-white sm:text-[4.25rem]">
            Join us this Sabbath
          </p>
          <p className="mt-5 max-w-lg text-lg text-white/70">
            Saturdays from 09:00 at {site.address.street}. Stay for lunch and the afternoon if you can.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
          <ButtonLink href="/visit" variant="gold">
            Plan your visit
          </ButtonLink>
          <ButtonLink href="/contact" variant="light">
            Contact us
          </ButtonLink>
        </div>
      </Container>

      {/* Directory */}
      <Container className="grid gap-14 py-16 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Wordmark size="lg" />
          <address className="mt-8 text-[0.9375rem] not-italic leading-relaxed">
            <a href={mapsLinkOf(site)} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              {addressOf(site)}
            </a>
            <br />
            <a href={`mailto:${site.email}`} className="hover:text-white">
              {site.email}
            </a>
          </address>
          <ul className="mt-6 flex gap-5 text-[0.9375rem]">
            {site.social.map((s) => (
              <li key={s.label}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline text-white">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-5">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="font-display text-[1.35rem] font-medium text-gold-300 italic">{col.title}</h2>
              <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="md:col-span-2 lg:col-span-3">
          <h2 className="font-display text-[1.35rem] font-medium text-gold-300 italic">Newsletter</h2>
          <p className="mt-4 mb-5 text-[0.9375rem]">News, events and the Sabbath programme, by email.</p>
          <NewsletterForm dark compact />
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-7 text-sm text-white/50 sm:flex-row sm:justify-between">
          <p>
            © {year} {site.name}. Part of the worldwide Seventh-day Adventist Church.
          </p>
          <div className="flex gap-6">
            <span>Saturday {site.services[0]?.start ?? "09:00"}–{site.services.at(-1)?.end ?? "16:30"}, Friday Vespers online</span>
            <Link href="/privacy" className="hover:text-white">
              Privacy notice
            </Link>
          </div>
        </Container>
      </div>
    </footer>
  );
}

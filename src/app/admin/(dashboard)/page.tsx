import Link from "next/link";
import { adminGet } from "@/lib/api/session";
import { Card, PageHeader, primaryButton, secondaryButton } from "@/components/admin/ui";
import { formatLocalDateTime } from "@/lib/dates";

export const metadata = { title: "Overview" };

type Overview = {
  user: { name: string };
  content: { drafts: number; scheduled: number; upcoming: { id: string; title: string; startsAt: string }[] } | null;
  inbox: { registrations: number; followups: number; prayers: number; messages: number; testimonies: number } | null;
};

const toLocal = (iso: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)).replace(" ", "T");

export default async function Overview() {
  const data = await adminGet<Overview>("/overview");
  const tiles = data.inbox
    ? [
        { href: "/admin/inbox/registrations", label: "New community sign-ups", value: data.inbox.registrations },
        { href: "/admin/inbox/followups", label: "Visitors to contact", value: data.inbox.followups },
        { href: "/admin/inbox/prayers", label: "New prayer requests", value: data.inbox.prayers },
        { href: "/admin/inbox/messages", label: "New messages", value: data.inbox.messages },
        { href: "/admin/inbox/testimonies", label: "Testimonies to review", value: data.inbox.testimonies },
      ]
    : [];

  return (
    <div className="space-y-10">
      <PageHeader
        title={`Welcome, ${data.user.name.split(" ")[0]}`}
        actions={
          <>
            <Link href="/admin/content/announcements/new" className={secondaryButton}>
              New announcement
            </Link>
            <Link href="/admin/content/events/new" className={secondaryButton}>
              New event
            </Link>
            <Link href="/admin/content/programmes/new" className={primaryButton}>
              New Sabbath programme
            </Link>
          </>
        }
      />

      {tiles.length ? (
        <section aria-labelledby="inbox">
          <h2 id="inbox" className="font-display text-2xl font-medium">
            Inbox
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {tiles.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="block rounded-lg bg-white p-5 no-underline shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)] hover:ring-2 hover:ring-gold-500/50">
                  <span className="block font-display text-5xl font-medium text-navy-800 tabular-nums lining-nums">{t.value}</span>
                  <span className="mt-1 block text-[0.9375rem] text-muted">{t.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.content ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="font-display text-2xl font-medium">Content</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[0.9375rem] text-muted">Drafts</dt>
                <dd className="font-display text-4xl font-medium tabular-nums lining-nums">{data.content.drafts}</dd>
              </div>
              <div>
                <dt className="text-[0.9375rem] text-muted">Scheduled to publish</dt>
                <dd className="font-display text-4xl font-medium tabular-nums lining-nums">{data.content.scheduled}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="font-display text-2xl font-medium">Coming up</h2>
            {data.content.upcoming.length ? (
              <ul className="mt-4 divide-y divide-line">
                {data.content.upcoming.map((e) => (
                  <li key={e.id} className="flex justify-between gap-4 py-2.5 text-[0.9375rem]">
                    <Link href={`/admin/content/events/${e.id}`} className="link-underline text-navy-800">
                      {e.title}
                    </Link>
                    <span className="shrink-0 text-muted tabular-nums">{formatLocalDateTime(toLocal(e.startsAt))}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[0.9375rem] text-muted">No one-off events are scheduled. Weekly services are listed under Events.</p>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}

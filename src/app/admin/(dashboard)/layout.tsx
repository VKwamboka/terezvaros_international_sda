import Link from "next/link";
import { Wordmark } from "@/components/Brand";
import { AdminNav, type NavGroup } from "@/components/admin/AdminNav";
import { RESOURCES } from "@/components/admin/resources";
import { adminGet, can, requireSession } from "@/lib/api/session";

type Overview = { inbox: Record<string, number> | null };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const overview = await adminGet<Overview>("/overview");
  const inbox = overview.inbox;

  const groups: NavGroup[] = [
    { label: "Dashboard", links: [{ href: "/admin", label: "Overview" }] },
    {
      label: "Website content",
      links: [...RESOURCES.map((r) => ({ href: `/admin/content/${r.key}`, label: r.label })), { href: "/admin/media", label: "Media library" }],
    },
  ];
  if (inbox) {
    groups.push({
      label: "Inbox",
      links: [
        { href: "/admin/inbox/registrations", label: "Community sign-ups", count: inbox.registrations },
        { href: "/admin/inbox/followups", label: "Visitor follow-ups", count: inbox.followups },
        { href: "/admin/inbox/prayers", label: "Prayer requests", count: inbox.prayers },
        { href: "/admin/inbox/messages", label: "Messages", count: inbox.messages },
        { href: "/admin/inbox/testimonies", label: "Testimonies", count: inbox.testimonies },
        { href: "/admin/inbox/subscribers", label: "Newsletter" },
      ],
    });
  }
  const manage = [{ href: "/admin/settings", label: "Church details" }];
  if (can(session, "users:manage")) manage.push({ href: "/admin/users", label: "Users" });
  if (can(session, "audit:read")) manage.push({ href: "/admin/activity", label: "Activity log" });
  manage.push({ href: "/admin/account", label: "My account" });
  groups.push({ label: "Manage", links: manage });

  return (
    <>
      <header className="relative bg-navy-950">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/admin" className="no-underline" aria-label="Dashboard home">
            <Wordmark />
          </Link>
          <span className="flex items-center gap-3">
            <Link href="/" className="hidden text-sm text-white/75 no-underline hover:text-white sm:inline">
              View website
            </Link>
            <span className="lg:hidden">
              <AdminNav groups={groups} csrfToken={session.csrfToken} userName={session.user.name} />
            </span>
          </span>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl gap-10 px-5 py-10 sm:px-8">
        <div className="hidden lg:block">
          <AdminNav groups={groups} csrfToken={session.csrfToken} userName={session.user.name} />
        </div>
        <div className="min-w-0 flex-1">
          {children}
        </div>
      </div>
    </>
  );
}

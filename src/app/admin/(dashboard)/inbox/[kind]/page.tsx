import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet, can, requireSession } from "@/lib/api/session";
import { inboxByKey } from "@/components/admin/inbox";
import { SubmissionCard } from "@/components/admin/SubmissionCard";
import { Empty, PageHeader, Pagination } from "@/components/admin/ui";

export async function generateMetadata({ params }: PageProps<"/admin/inbox/[kind]">) {
  return { title: inboxByKey((await params).kind)?.label ?? "Inbox" };
}

export default async function InboxPage({ params, searchParams }: PageProps<"/admin/inbox/[kind]">) {
  const { kind } = await params;
  const config = inboxByKey(kind);
  if (!config) notFound();
  const session = await requireSession();
  if (!can(session, "submissions:read")) notFound();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await adminGet<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number }>(
    `/submissions/${kind}?${new URLSearchParams({ page: String(page), pageSize: "20", ...(status ? { status } : {}) })}`,
  );
  const canWrite = kind === "testimonies" ? can(session, "testimonies:moderate") : can(session, "submissions:write");

  return (
    <div className="space-y-6">
      <PageHeader title={config.label} intro={config.intro} />
      <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {[{ value: "", label: "All" }, ...config.statuses].map((s) => (
          <Link
            key={s.value}
            href={`/admin/inbox/${kind}${s.value ? `?status=${s.value}` : ""}`}
            aria-current={status === s.value ? "page" : undefined}
            className="rounded-full border border-navy-800/20 px-3.5 py-1 text-[0.875rem] text-ink no-underline hover:border-navy-800 aria-[current=page]:border-navy-800 aria-[current=page]:bg-navy-800 aria-[current=page]:text-white"
          >
            {s.label}
          </Link>
        ))}
      </nav>
      {data.items.length ? (
        <ul className="space-y-4">
          {data.items.map((row) => (
            <SubmissionCard key={String(row.id)} kind={kind} row={row} canWrite={canWrite} />
          ))}
        </ul>
      ) : (
        <Empty>Nothing here{status ? " with this status" : " yet"}.</Empty>
      )}
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={(p) => `/admin/inbox/${kind}?${new URLSearchParams({ page: String(p), ...(status ? { status } : {}) })}`} />
    </div>
  );
}

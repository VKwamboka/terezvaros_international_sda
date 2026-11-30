import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet } from "@/lib/api/session";
import { CATEGORY_LABELS, WEEKDAYS, resourceByKey, type Column } from "@/components/admin/resources";
import { Badge, Empty, PageHeader, Pagination, displayStatus, inputClass, primaryButton, secondaryButton } from "@/components/admin/ui";
import { budapestNowLocal, formatDay, formatLocalDateTime } from "@/lib/dates";

type List = { items: Record<string, unknown>[]; total: number; page: number; pageSize: number };

export async function generateMetadata({ params }: PageProps<"/admin/content/[resource]">) {
  const { resource } = await params;
  return { title: resourceByKey(resource)?.label ?? "Content" };
}

function cell(item: Record<string, unknown>, c: Column) {
  const v = item[c.key];
  if (v === null || v === undefined || v === "") return <span className="text-muted">—</span>;
  switch (c.format) {
    case "date":
      return formatDay(String(v), { weekday: undefined });
    case "datetime":
      return formatLocalDateTime(String(v));
    case "weekday":
      return WEEKDAYS[Number(v)]?.label;
    case "bool":
      return v ? "Yes" : "No";
    case "category":
      return CATEGORY_LABELS[String(v)] ?? String(v);
    default:
      return String(v);
  }
}

const FILTERS = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "DRAFT", label: "Drafts" },
  { value: "ARCHIVED", label: "Archived" },
];

export default async function ContentList({ params, searchParams }: PageProps<"/admin/content/[resource]">) {
  const { resource } = await params;
  const config = resourceByKey(resource);
  if (!config) notFound();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "ALL";
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const query = new URLSearchParams({ status, page: String(page), ...(q ? { q } : {}) });
  const data = await adminGet<List>(`/content/${resource}?${query}`);
  const now = budapestNowLocal();
  const href = (next: Record<string, string>) => `/admin/content/${resource}?${new URLSearchParams({ status, ...(q ? { q } : {}), ...next })}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.label}
        intro={config.intro}
        actions={
          <Link href={`/admin/content/${resource}/new`} className={primaryButton}>
            New {config.singular}
          </Link>
        }
      />
      {sp.deleted ? <p role="status" className="rounded-md bg-gold-300/25 px-4 py-3 text-[0.9375rem]">Deleted.</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {config.hasStatus ? (
          <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            {FILTERS.filter((f) => config.hasSchedule || f.value !== "SCHEDULED").map((f) => (
              <Link
                key={f.value}
                href={href({ status: f.value, page: "1" })}
                aria-current={status === f.value ? "page" : undefined}
                className="rounded-full border border-navy-800/20 px-3.5 py-1 text-[0.875rem] text-ink no-underline hover:border-navy-800 aria-[current=page]:border-navy-800 aria-[current=page]:bg-navy-800 aria-[current=page]:text-white"
              >
                {f.label}
              </Link>
            ))}
          </nav>
        ) : (
          <span />
        )}
        <form className="flex gap-2" action={`/admin/content/${resource}`}>
          <input type="hidden" name="status" value={status} />
          <input type="search" name="q" defaultValue={q} placeholder="Search" aria-label={`Search ${config.label.toLowerCase()}`} className={`${inputClass} mt-0 w-56`} />
          <button className={secondaryButton}>Search</button>
        </form>
      </div>

      {data.items.length ? (
        <div className="overflow-x-auto rounded-lg bg-white shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="border-b border-line text-[0.8125rem] text-muted">
              <tr>
                {config.columns.map((c) => (
                  <th key={c.key} scope="col" className="px-4 py-3 font-semibold">
                    {c.label}
                  </th>
                ))}
                {config.hasStatus ? (
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                ) : null}
                {resource === "events" ? (
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Event
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((item) => (
                <tr key={String(item.id)} className="hover:bg-stone/40">
                  {config.columns.map((c, i) => (
                    <td key={c.key} className="px-4 py-3 align-top">
                      {i === 0 ? (
                        <Link href={`/admin/content/${resource}/${item.id}`} className="font-semibold text-navy-800 underline-offset-4 hover:underline">
                          {cell(item, c)}
                        </Link>
                      ) : (
                        cell(item, c)
                      )}
                    </td>
                  ))}
                  {config.hasStatus ? (
                    <td className="px-4 py-3 align-top">
                      <Badge status={displayStatus(item as { status?: string; publishAt?: string | null }, now)} />
                    </td>
                  ) : null}
                  {resource === "events" ? (
                    <td className="px-4 py-3 align-top">
                      <Badge status={String(item.state)} />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{q || status !== "ALL" ? "Nothing matches. Try another filter or search." : `No ${config.label.toLowerCase()} yet.`}</Empty>
      )}
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={(p) => href({ page: String(p) })} />
    </div>
  );
}

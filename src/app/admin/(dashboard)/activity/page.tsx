import { notFound } from "next/navigation";
import { adminGet, can, requireSession } from "@/lib/api/session";
import { Empty, PageHeader, Pagination } from "@/components/admin/ui";

export const metadata = { title: "Activity log" };

type Entry = { id: string; action: string; entity: string; summary: string | null; createdAt: string; actor: { name: string } | null };

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Budapest", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
const describe = (action: string) => action.replace(/[._]/g, " ");

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const session = await requireSession();
  if (!can(session, "audit:read")) notFound();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const data = await adminGet<{ items: Entry[]; total: number; page: number; pageSize: number }>(`/audit?page=${page}`);
  return (
    <div className="space-y-6">
      <PageHeader title="Activity log" intro="Who changed what, and when. Kept for three years. It never includes the content of personal messages." />
      {data.items.length ? (
        <div className="overflow-x-auto rounded-lg bg-white shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="border-b border-line text-[0.8125rem] text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">When</th>
                <th scope="col" className="px-4 py-3">Who</th>
                <th scope="col" className="px-4 py-3">What</th>
                <th scope="col" className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted">{when(e.createdAt)}</td>
                  <td className="px-4 py-2.5">{e.actor?.name ?? "System"}</td>
                  <td className="px-4 py-2.5">{describe(e.action)}</td>
                  <td className="px-4 py-2.5 text-muted">{e.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No activity yet.</Empty>
      )}
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={(p) => `/admin/activity?page=${p}`} />
    </div>
  );
}

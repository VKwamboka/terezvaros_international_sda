import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet, can, requireSession } from "@/lib/api/session";
import { ApiError } from "@/lib/api/errors";
import { resourceByKey } from "@/components/admin/resources";
import { ResourceEditor } from "@/components/admin/ResourceEditor";
import { Badge, PageHeader, displayStatus } from "@/components/admin/ui";
import { budapestNowLocal, formatDay } from "@/lib/dates";

export const metadata = { title: "Edit" };

export default async function EditItem({ params, searchParams }: PageProps<"/admin/content/[resource]/[id]">) {
  const { resource, id } = await params;
  const config = resourceByKey(resource);
  if (!config) notFound();
  const session = await requireSession();
  const sp = await searchParams;
  let item: Record<string, unknown>;
  try {
    item = (await adminGet<{ item: Record<string, unknown> }>(`/content/${resource}/${id}`)).item;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const now = budapestNowLocal();
  const title = config.key === "programmes" ? `Sabbath ${formatDay(String(item.date), { weekday: undefined })}` : String(item[config.titleField] ?? config.singular);

  return (
    <div className="space-y-6">
      <Link href={`/admin/content/${resource}`} className="link-underline text-[0.9375rem] text-navy-800">
        ← {config.label}
      </Link>
      <PageHeader
        title={title}
        actions={config.hasStatus ? <Badge status={displayStatus(item as { status?: string; publishAt?: string | null }, now)} /> : null}
      />
      {sp.saved ? <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-[0.9375rem] text-emerald-900">Created.</p> : null}
      <ResourceEditor
        resource={resource}
        item={item}
        canPublish={can(session, "content:publish")}
        canDelete={can(session, "content:delete")}
        nowLocal={now}
      />
    </div>
  );
}

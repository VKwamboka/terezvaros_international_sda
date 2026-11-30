import Link from "next/link";
import { notFound } from "next/navigation";
import { can, requireSession } from "@/lib/api/session";
import { resourceByKey } from "@/components/admin/resources";
import { ResourceEditor } from "@/components/admin/ResourceEditor";
import { PageHeader } from "@/components/admin/ui";
import { budapestNowLocal } from "@/lib/dates";

export const metadata = { title: "New" };

export default async function NewItem({ params }: PageProps<"/admin/content/[resource]/new">) {
  const { resource } = await params;
  const config = resourceByKey(resource);
  if (!config) notFound();
  const session = await requireSession();
  return (
    <div className="space-y-6">
      <Link href={`/admin/content/${resource}`} className="link-underline text-[0.9375rem] text-navy-800">
        ← {config.label}
      </Link>
      <PageHeader title={`New ${config.singular}`} />
      <ResourceEditor resource={resource} item={null} canPublish={can(session, "content:publish")} canDelete={false} nowLocal={budapestNowLocal()} />
    </div>
  );
}

import { adminGet, can, requireSession } from "@/lib/api/session";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import type { MediaItem } from "@/components/admin/MediaPicker";
import { PageHeader, Pagination } from "@/components/admin/ui";

export const metadata = { title: "Media library" };

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  const session = await requireSession();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const data = await adminGet<{ items: MediaItem[]; total: number; page: number; pageSize: number }>(`/media?page=${page}&pageSize=30`);
  return (
    <div className="space-y-6">
      <PageHeader title="Media library" intro="Photos and posters used on the website. Images in use can't be deleted until they're removed from that content." />
      <MediaLibrary items={data.items} canDelete={can(session, "media:delete")} />
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={(p) => `/admin/media?page=${p}`} />
    </div>
  );
}

import { notFound } from "next/navigation";
import { adminGet, can, requireSession } from "@/lib/api/session";
import { UsersManager } from "@/components/admin/UsersManager";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const session = await requireSession();
  if (!can(session, "users:manage")) notFound();
  const [users, roles] = await Promise.all([
    adminGet<{ items: Parameters<typeof UsersManager>[0]["users"] }>("/users"),
    adminGet<{ items: Parameters<typeof UsersManager>[0]["roles"] }>("/users/roles"),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Users" intro="People who can sign in to this dashboard. Administrators can see personal data from the forms; editors manage content only." />
      <UsersManager users={users.items} roles={roles.items} currentUserId={session.user.id} />
    </div>
  );
}

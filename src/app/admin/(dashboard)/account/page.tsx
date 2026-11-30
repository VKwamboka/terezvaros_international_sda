import { requireSession } from "@/lib/api/session";
import { ChangePassword } from "@/components/admin/ChangePassword";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const { user } = await requireSession();
  return (
    <div className="space-y-6">
      <PageHeader title="My account" intro={`${user.name} · ${user.email} · ${user.roles.join(", ")}`} />
      <Card>
        <h2 className="font-display text-2xl font-medium">Change password</h2>
        <p className="mt-1 mb-5 text-[0.9375rem] text-muted">Changing it signs you out on every other device.</p>
        <ChangePassword />
      </Card>
    </div>
  );
}

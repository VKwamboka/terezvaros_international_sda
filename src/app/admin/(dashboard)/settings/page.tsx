import { adminGet, can, requireSession } from "@/lib/api/session";
import { SettingsForms } from "@/components/admin/SettingsForms";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Church details" };

export default async function SettingsPage() {
  const session = await requireSession();
  const { settings } = await adminGet<{ settings: Parameters<typeof SettingsForms>[0]["settings"] }>("/settings");
  const canEdit = can(session, "settings:write");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Church details"
        intro={canEdit ? "Contact details, service times and links shown across the website." : "Only administrators can change these details."}
      />
      <SettingsForms settings={settings} canEdit={canEdit} />
    </div>
  );
}

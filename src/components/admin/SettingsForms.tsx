"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { Card, inputClass, primaryButton, secondaryButton } from "./ui";

type Settings = {
  church: { name: string; shortName: string; denomination: string; tagline: string; language: string };
  address: { street: string; postalCode: string; city: string; country: string; countryCode: string; geo: { lat: number; lng: number } | null };
  contact: { email: string; phone: string | null; whatsapp: string | null };
  services: { label: string; day: string; start: string; end: string }[];
  social: { label: string; url: string }[];
  giving: { accountHolder: string; accountNumber: string; bank: string } | null;
};

function Section<K extends keyof Settings>({
  title,
  intro,
  settingKey,
  initial,
  canEdit,
  children,
  toValue = (v) => v as Settings[K],
}: {
  title: string;
  intro?: string;
  settingKey: K;
  initial: Settings[K];
  canEdit: boolean;
  toValue?: (draft: Settings[K]) => Settings[K];
  children: (draft: Settings[K], set: (d: Settings[K]) => void, errors: Record<string, string>) => ReactNode;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    setNote(null);
    setErrors({});
    try {
      await api("PUT", `/admin/settings/${settingKey}`, { value: toValue(draft) });
      setNote({ ok: true, text: "Saved. The website updates within a minute." });
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fields ?? {});
      setNote({ ok: false, text: e instanceof ApiError ? e.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <h2 className="font-display text-2xl font-medium">{title}</h2>
      {intro ? <p className="mt-1 text-[0.9375rem] text-muted">{intro}</p> : null}
      <fieldset disabled={!canEdit} className="mt-5 space-y-4">
        {children(draft, setDraft, errors)}
      </fieldset>
      {canEdit ? (
        <div className="mt-5 flex items-center gap-4">
          <button type="button" className={primaryButton} disabled={busy} onClick={save}>
            {busy ? "Saving…" : "Save"}
          </button>
          {note ? (
            <p role={note.ok ? "status" : "alert"} className={`text-[0.9375rem] ${note.ok ? "text-emerald-900" : "font-medium text-red-800"}`}>
              {note.text}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

function Input({ label, value, onChange, error, type = "text", hint }: { label: string; value: string; onChange: (v: string) => void; error?: string; type?: string; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold">
        {label}
      </label>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      <input id={id} type={type} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} />
      {error ? <p className="mt-1 text-sm font-medium text-red-800">{error}</p> : null}
    </div>
  );
}

export function SettingsForms({ settings, canEdit }: { settings: Settings; canEdit: boolean }) {
  return (
    <div className="space-y-6">
      <Section title="Contact" settingKey="contact" initial={settings.contact} canEdit={canEdit}>
        {(d, set, e) => (
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Email" type="email" value={d.email} onChange={(v) => set({ ...d, email: v })} error={e.email} />
            <Input label="Phone (optional)" value={d.phone ?? ""} onChange={(v) => set({ ...d, phone: v })} error={e.phone} />
            <Input label="WhatsApp (optional)" value={d.whatsapp ?? ""} onChange={(v) => set({ ...d, whatsapp: v })} error={e.whatsapp} hint="With country code" />
          </div>
        )}
      </Section>

      <Section title="Address" settingKey="address" initial={settings.address} canEdit={canEdit}>
        {(d, set, e) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Street" value={d.street} onChange={(v) => set({ ...d, street: v })} error={e.street} />
            <Input label="Postal code" value={d.postalCode} onChange={(v) => set({ ...d, postalCode: v })} error={e.postalCode} />
            <Input label="City" value={d.city} onChange={(v) => set({ ...d, city: v })} error={e.city} />
            <Input label="Country" value={d.country} onChange={(v) => set({ ...d, country: v })} error={e.country} />
          </div>
        )}
      </Section>

      <Section
        title="Service times"
        intro="Shown in the footer, on Plan Your Visit and in search results."
        settingKey="services"
        initial={settings.services}
        canEdit={canEdit}
      >
        {(d, set, e) => (
          <>
            {d.map((s, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-[1fr_8rem_7rem_7rem_auto] sm:items-end">
                <Input label="Label" value={s.label} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, label: v } : x)))} error={e[`${i}.label`]} />
                <Input label="Day" value={s.day} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, day: v } : x)))} error={e[`${i}.day`]} />
                <Input label="Start" type="time" value={s.start} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, start: v } : x)))} error={e[`${i}.start`]} />
                <Input label="End" type="time" value={s.end} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, end: v } : x)))} error={e[`${i}.end`]} />
                <button type="button" className={secondaryButton} onClick={() => set(d.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className={secondaryButton} onClick={() => set([...d, { label: "", day: "Saturday", start: "09:00", end: "12:00" }])}>
              Add a service time
            </button>
          </>
        )}
      </Section>

      <Section title="Social media" settingKey="social" initial={settings.social} canEdit={canEdit}>
        {(d, set, e) => (
          <>
            {d.map((s, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
                <Input label="Name" value={s.label} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, label: v } : x)))} error={e[`${i}.label`]} />
                <Input label="Link" type="url" value={s.url} onChange={(v) => set(d.map((x, j) => (j === i ? { ...x, url: v } : x)))} error={e[`${i}.url`]} />
                <button type="button" className={secondaryButton} onClick={() => set(d.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className={secondaryButton} onClick={() => set([...d, { label: "", url: "https://" }])}>
              Add a link
            </button>
          </>
        )}
      </Section>

      <Section
        title="Giving"
        intro="Bank details for giving, shown on Plan Your Visit and the Sabbath programme. Clear all three fields to hide them."
        settingKey="giving"
        initial={settings.giving ?? { accountHolder: "", accountNumber: "", bank: "" }}
        canEdit={canEdit}
        toValue={(d) => (d && (d.accountHolder || d.accountNumber || d.bank) ? d : null)}
      >
        {(d, set, e) => {
          const v = d ?? { accountHolder: "", accountNumber: "", bank: "" };
          return (
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Account holder" value={v.accountHolder} onChange={(x) => set({ ...v, accountHolder: x })} error={e.accountHolder} />
              <Input label="Account number" value={v.accountNumber} onChange={(x) => set({ ...v, accountNumber: x })} error={e.accountNumber} />
              <Input label="Bank" value={v.bank} onChange={(x) => set({ ...v, bank: x })} error={e.bank} />
            </div>
          );
        }}
      </Section>

      <Section title="Church" intro="The name and description used across the site." settingKey="church" initial={settings.church} canEdit={canEdit}>
        {(d, set, e) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={d.name} onChange={(v) => set({ ...d, name: v })} error={e.name} />
            <Input label="Short name" value={d.shortName} onChange={(v) => set({ ...d, shortName: v })} error={e.shortName} />
            <div className="sm:col-span-2">
              <Input label="Description" value={d.tagline} onChange={(v) => set({ ...d, tagline: v })} error={e.tagline} />
            </div>
            <Input label="Language of services" value={d.language} onChange={(v) => set({ ...d, language: v })} error={e.language} />
          </div>
        )}
      </Section>
    </div>
  );
}

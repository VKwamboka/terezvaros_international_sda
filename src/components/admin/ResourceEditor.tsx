"use client";

/* eslint-disable @next/next/no-img-element -- dashboard thumbnails */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { ImageField, MediaPicker, type MediaItem } from "./MediaPicker";
import { resourceByKey, type FieldDef } from "./resources";
import { Badge, dangerButton, inputClass, primaryButton, secondaryButton } from "./ui";

type Values = Record<string, unknown>;
type Item = Values & { id?: string; status?: string; state?: string; stateNote?: string | null };

const SECTIONS = [
  { value: "EARLY_MORNING", label: "Early morning" },
  { value: "DIVINE_SERVICE", label: "Divine service" },
  { value: "AFTERNOON", label: "Afternoon" },
];

/** Turns an item from the API into form values (lists become text, numbers become strings). */
function toValues(fields: FieldDef[], item: Item, defaults: Values): Values {
  const out: Values = { ...defaults };
  for (const f of fields) {
    const v = item[f.name];
    if (v === undefined) continue;
    if (f.type === "paragraphs") out[f.name] = Array.isArray(v) ? v.join("\n\n") : v;
    else if (f.type === "lines") out[f.name] = Array.isArray(v) ? v.join("\n") : v;
    else if (f.type === "number" || f.type === "select") out[f.name] = v === null ? "" : String(v);
    else out[f.name] = v;
  }
  for (const k of ["status", "publishAt", "unpublishAt"]) if (item[k] !== undefined) out[k] = item[k] ?? "";
  return out;
}

/** The media record shown as preview for an image field: posterId → poster, imageId → image… */
const previewKey = (name: string) => name.replace(/Id$/, "");

const visible = (f: FieldDef, values: Values) =>
  !("showIf" in f) || !f.showIf || f.showIf.in.includes(String(values[f.showIf.field] ?? ""));

export function ResourceEditor({
  resource,
  item,
  canPublish,
  canDelete,
  nowLocal,
}: {
  resource: string;
  item: Item | null;
  canPublish: boolean;
  canDelete: boolean;
  nowLocal: string;
}) {
  const config = resourceByKey(resource)!;
  const router = useRouter();
  const [values, setValues] = useState<Values>(() =>
    toValues(config.fields, item ?? {}, { ...(config.defaults ?? {}), ...(config.hasStatus ? { status: "DRAFT", publishAt: "", unpublishAt: "" } : {}) }),
  );
  const [media, setMedia] = useState<Record<string, MediaItem | null>>(() => {
    const out: Record<string, MediaItem | null> = {};
    for (const f of config.fields) if (f.type === "image") out[f.name] = (item?.[previewKey(f.name)] as MediaItem | null) ?? null;
    return out;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (name: string, value: unknown) => setValues((v) => ({ ...v, [name]: value }));

  const base = `/admin/content/${resource}`;

  async function run(action: () => Promise<unknown>, done: string, patch?: Values) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (patch) setValues((v) => ({ ...v, ...patch }));
      setMessage({ tone: "ok", text: done });
      router.refresh();
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof ApiError ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    const body: Values = {};
    for (const f of config.fields) {
      if (!visible(f, values) && !["kind"].includes(f.name)) {
        body[f.name] = f.type === "checkbox" ? false : "";
        continue;
      }
      const v = values[f.name];
      body[f.name] = f.type === "number" ? (v === "" || v === undefined ? 0 : Number(v)) : v ?? "";
    }
    if (config.hasStatus) body.status = values.status ?? "DRAFT";
    if (config.hasSchedule) {
      body.publishAt = values.publishAt ?? "";
      body.unpublishAt = values.unpublishAt ?? "";
    }
    try {
      if (item?.id) {
        await api("PUT", `${base}/${item.id}`, body);
        setMessage({ tone: "ok", text: "Saved." });
        router.refresh();
      } else {
        const res = await api<{ item: { id: string } }>("POST", base, body);
        router.replace(`/admin/content/${resource}/${res.item.id}?saved=1`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields ?? {});
        setMessage({ tone: "error", text: error.message });
      } else {
        setMessage({ tone: "error", text: "Something went wrong. Please try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  const publicPath = item?.id && item.status === "PUBLISHED" ? config.publicPath?.(item) : null;

  return (
    <form onSubmit={save} noValidate className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6 rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)] sm:p-8">
        {config.fields.filter((f) => visible(f, values)).map((f) => (
          <FieldInput
            key={f.name}
            field={f}
            value={values[f.name]}
            error={errors[f.name]}
            errors={errors}
            media={media[f.name] ?? null}
            onChange={(v) => set(f.name, v)}
            onMedia={(m) => setMedia((old) => ({ ...old, [f.name]: m }))}
          />
        ))}
      </div>

      <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-5 rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
          {config.hasStatus ? (
            <>
              <Labelled label="Status" error={errors.status} required>
                {(id) => (
                  <select
                    id={id}
                    className={inputClass}
                    value={String(values.status ?? "DRAFT")}
                    onChange={(e) => set("status", e.target.value)}
                    disabled={!canPublish}
                  >
                    <option value="DRAFT">Draft (not on the website)</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                )}
              </Labelled>
              {config.hasSchedule ? (
                <>
                  <Labelled label="Publish from" hint="Leave empty to publish straight away." error={errors.publishAt}>
                    {(id) => (
                      <input id={id} type="datetime-local" className={inputClass} value={String(values.publishAt ?? "")} onChange={(e) => set("publishAt", e.target.value)} />
                    )}
                  </Labelled>
                  <Labelled label="Publish until" hint="Hidden again after this time." error={errors.unpublishAt}>
                    {(id) => (
                      <input id={id} type="datetime-local" className={inputClass} value={String(values.unpublishAt ?? "")} onChange={(e) => set("unpublishAt", e.target.value)} />
                    )}
                  </Labelled>
                  {values.status === "PUBLISHED" && values.publishAt && String(values.publishAt) > nowLocal ? (
                    <p className="text-sm text-sky-900">Scheduled: it will appear on the website at the time above (Budapest time).</p>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
          <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
            {busy ? "Saving…" : item?.id ? "Save changes" : `Create ${config.singular}`}
          </button>
          {message ? (
            <p role={message.tone === "error" ? "alert" : "status"} className={`text-[0.9375rem] ${message.tone === "error" ? "font-medium text-red-800" : "text-emerald-900"}`}>
              {message.text}
            </p>
          ) : null}
          {publicPath ? (
            <Link href={publicPath} target="_blank" className="link-underline block text-[0.9375rem] text-navy-800">
              View on the website
            </Link>
          ) : null}
        </div>

        {resource === "events" && item?.id && canPublish ? (
          <EventState item={item} busy={busy} run={run} base={base} />
        ) : null}

        {item?.id && (canPublish || canDelete) ? (
          <div className="space-y-3 rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
            {config.hasStatus && canPublish ? (
              <>
                {values.status !== "PUBLISHED" ? (
                  <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/publish`, { publishNow: true }), "Published.", { status: "PUBLISHED", publishAt: "", unpublishAt: "" })}>
                    Publish now
                  </button>
                ) : (
                  <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/unpublish`), "Unpublished. It's now a draft.", { status: "DRAFT" })}>
                    Unpublish
                  </button>
                )}
                {values.status !== "ARCHIVED" ? (
                  <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/archive`), "Archived.", { status: "ARCHIVED" })}>
                    Archive
                  </button>
                ) : null}
              </>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                className={`${dangerButton} w-full`}
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm(`Delete this ${config.singular} permanently? This can't be undone.`)) return;
                  setBusy(true);
                  try {
                    await api("DELETE", `${base}/${item.id}`);
                    router.replace(`/admin/content/${resource}?deleted=1`);
                  } catch (error) {
                    setMessage({ tone: "error", text: error instanceof ApiError ? error.message : "Couldn't delete." });
                    setBusy(false);
                  }
                }}
              >
                Delete permanently
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>
    </form>
  );
}

function EventState({ item, busy, run, base }: { item: Item; busy: boolean; base: string; run: (a: () => Promise<unknown>, done: string, patch?: Values) => void }) {
  const [note, setNote] = useState(item.stateNote ?? "");
  const id = useId();
  const state = item.state ?? "SCHEDULED";
  return (
    <div className="space-y-3 rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
      <p className="flex items-center justify-between text-[0.9375rem] font-semibold">
        Event status <Badge status={state} />
      </p>
      {state === "SCHEDULED" ? (
        <>
          <label htmlFor={id} className="block text-sm text-muted">
            Note for visitors (optional)
          </label>
          <input id={id} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: moved to 12 December" maxLength={400} />
          <button type="button" className={`${dangerButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/state`, { state: "CANCELLED", note }), "Marked as cancelled.")}>
            Mark as cancelled
          </button>
          <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/state`, { state: "COMPLETED", note }), "Marked as completed.")}>
            Mark as completed
          </button>
        </>
      ) : (
        <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={() => run(() => api("POST", `${base}/${item.id}/state`, { state: "SCHEDULED" }), "Back to scheduled.")}>
          Set back to scheduled
        </button>
      )}
    </div>
  );
}

function Labelled({ label, hint, error, required, children }: { label: string; hint?: string; error?: string; required?: boolean; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {required ? null : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint ? <p className="mt-0.5 text-sm text-muted">{hint}</p> : null}
      {children(id)}
      {error ? (
        <p className="mt-1 text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function FieldInput({
  field: f,
  value,
  error,
  errors,
  media,
  onChange,
  onMedia,
}: {
  field: FieldDef;
  value: unknown;
  error?: string;
  errors: Record<string, string>;
  media: MediaItem | null;
  onChange: (v: unknown) => void;
  onMedia: (m: MediaItem | null) => void;
}) {
  // Selects always hold a value, so they're never marked "(optional)".
  const required = f.type === "select" || ("required" in f ? Boolean(f.required) : false);
  const hint = "hint" in f ? f.hint : undefined;
  if (f.type === "checkbox") {
    return (
      <label className="flex items-start gap-3 text-[0.9375rem]">
        <input type="checkbox" className="mt-1 size-4 accent-navy-800" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span>
          <span className="font-semibold">{f.label}</span>
          {hint ? <span className="block text-sm text-muted">{hint}</span> : null}
        </span>
      </label>
    );
  }
  if (f.type === "programmeItems") return <ProgrammeItems value={(value as ProgrammeRow[]) ?? []} onChange={onChange} errors={errors} />;
  if (f.type === "photos") return <Photos value={(value as PhotoRow[]) ?? []} onChange={onChange} errors={errors} />;
  return (
    <Labelled label={f.label} hint={hint} error={error} required={required}>
      {(id) => {
        const common = { id, "aria-invalid": error ? true : undefined, className: inputClass };
        const str = value === null || value === undefined ? "" : String(value);
        switch (f.type) {
          case "textarea":
          case "paragraphs":
          case "lines":
            return <textarea {...common} rows={f.rows ?? 4} value={str} onChange={(e) => onChange(e.target.value)} />;
          case "select":
            return (
              <select {...common} value={str} onChange={(e) => onChange(e.target.value)}>
                {f.options.some((o) => o.value === "") ? null : <option value="" disabled>Choose…</option>}
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
          case "image":
            return (
              <ImageField
                id={id}
                value={(value as string | null) ?? null}
                preview={media}
                onChange={(mediaId, m) => {
                  onChange(mediaId);
                  onMedia(m);
                }}
              />
            );
          case "date":
            return <input {...common} type="date" value={str} onChange={(e) => onChange(e.target.value)} />;
          case "time":
            return <input {...common} type="time" value={str} onChange={(e) => onChange(e.target.value)} />;
          case "datetime":
            return <input {...common} type="datetime-local" value={str.slice(0, 16)} onChange={(e) => onChange(e.target.value)} />;
          case "number":
            return <input {...common} type="number" min={0} max={1000} value={str} onChange={(e) => onChange(e.target.value)} />;
          case "url":
            return <input {...common} type="url" inputMode="url" placeholder="https://" value={str} onChange={(e) => onChange(e.target.value)} />;
          case "slug":
            return <input {...common} value={str} onChange={(e) => onChange(e.target.value.toLowerCase())} spellCheck={false} />;
          default:
            return <input {...common} value={str} maxLength={"maxLength" in f ? f.maxLength : undefined} onChange={(e) => onChange(e.target.value)} />;
        }
      }}
    </Labelled>
  );
}

// ---------------------------------------------------------------------------
// Programme items: rows grouped by section
// ---------------------------------------------------------------------------
type ProgrammeRow = { section: string; start?: string | null; end?: string | null; activity: string; facilitator?: string | null; detail?: string | null };

function ProgrammeItems({ value, onChange, errors }: { value: ProgrammeRow[]; onChange: (v: ProgrammeRow[]) => void; errors: Record<string, string> }) {
  const update = (i: number, patch: Partial<ProgrammeRow>) => onChange(value.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="text-[0.9375rem] font-semibold text-ink">Programme</legend>
      <p className="mt-0.5 text-sm text-muted">Times are optional for divine-service items. Items keep this order within each section.</p>
      {errors.items ? <p className="mt-1 text-sm font-medium text-red-800">{errors.items}</p> : null}
      <ol className="mt-3 space-y-3">
        {value.map((row, i) => (
          <li key={i} className="rounded-md border border-line p-3">
            <div className="grid gap-2 sm:grid-cols-[11rem_1fr]">
              <select aria-label="Section" className={inputClass} value={row.section} onChange={(e) => update(i, { section: e.target.value })}>
                {SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <input
                aria-label="Activity"
                placeholder="Activity"
                className={inputClass}
                value={row.activity}
                aria-invalid={errors[`items.${i}.activity`] ? true : undefined}
                onChange={(e) => update(i, { activity: e.target.value })}
              />
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-[8rem_8rem_1fr_1fr]">
              <input aria-label="Start" type="time" className={inputClass} value={row.start ?? ""} onChange={(e) => update(i, { start: e.target.value })} />
              <input aria-label="End" type="time" className={inputClass} value={row.end ?? ""} onChange={(e) => update(i, { end: e.target.value })} />
              <input aria-label="Led by" placeholder="Led by" className={inputClass} value={row.facilitator ?? ""} onChange={(e) => update(i, { facilitator: e.target.value })} />
              <input aria-label="Detail" placeholder="Detail, e.g. hymn number" className={inputClass} value={row.detail ?? ""} onChange={(e) => update(i, { detail: e.target.value })} />
            </div>
            <div className="mt-2 flex justify-end gap-1">
              <button type="button" className={secondaryButton} aria-label={`Move item ${i + 1} up`} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className={secondaryButton} aria-label={`Move item ${i + 1} down`} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className={dangerButton} aria-label={`Remove item ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
            {Object.entries(errors)
              .filter(([k]) => k.startsWith(`items.${i}.`))
              .map(([k, m]) => (
                <p key={k} className="mt-1 text-sm font-medium text-red-800">
                  {m}
                </p>
              ))}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={`${secondaryButton} mt-3`}
        onClick={() => onChange([...value, { section: value.at(-1)?.section ?? "EARLY_MORNING", activity: "", start: "", end: "", facilitator: "", detail: "" }])}
      >
        Add a programme item
      </button>
    </fieldset>
  );
}

// ---------------------------------------------------------------------------
// Album photos
// ---------------------------------------------------------------------------
type PhotoRow = { mediaId: string; alt: string; media?: MediaItem | null };

function Photos({ value, onChange, errors }: { value: PhotoRow[]; onChange: (v: PhotoRow[]) => void; errors: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  return (
    <fieldset>
      <legend className="text-[0.9375rem] font-semibold text-ink">Photos</legend>
      <p className="mt-0.5 text-sm text-muted">Describe each photo for people using screen readers.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {value.map((p, i) => (
          <li key={`${p.mediaId}-${i}`} className="flex gap-3 rounded-md border border-line p-3">
            {p.media ? <img src={p.media.url} alt="" className="h-20 w-24 shrink-0 rounded object-cover" /> : null}
            <span className="flex-1">
              <textarea
                aria-label={`Description of photo ${i + 1}`}
                rows={2}
                className={inputClass}
                value={p.alt}
                aria-invalid={errors[`photos.${i}.alt`] ? true : undefined}
                onChange={(e) => onChange(value.map((row, j) => (j === i ? { ...row, alt: e.target.value } : row)))}
              />
              <button type="button" className="mt-1 text-sm text-red-800 underline" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                Remove
              </button>
              {errors[`photos.${i}.alt`] ? <span className="block text-sm font-medium text-red-800">{errors[`photos.${i}.alt`]}</span> : null}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className={`${secondaryButton} mt-3`} onClick={() => setOpen(true)}>
        Add a photo
      </button>
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(m) => onChange([...value, { mediaId: m.id, alt: m.alt, media: m }])} />
    </fieldset>
  );
}

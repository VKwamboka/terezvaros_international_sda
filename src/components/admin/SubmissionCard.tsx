"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { inboxByKey } from "./inbox";
import { Badge, dangerButton, inputClass, secondaryButton } from "./ui";

const when = (iso: unknown) =>
  iso ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Budapest", dateStyle: "medium", timeStyle: "short" }).format(new Date(String(iso))) : "—";

const enumLabel = (v: unknown) => String(v).charAt(0) + String(v).slice(1).toLowerCase().replace(/_/g, " ");

export function SubmissionCard({ kind, row, canWrite }: { kind: string; row: Record<string, unknown>; canWrite: boolean }) {
  const config = inboxByKey(kind)!;
  const router = useRouter();
  const [status, setStatus] = useState(config.statusField ? String(row[config.statusField]) : "");
  const [notes, setNotes] = useState(String(row.notes ?? ""));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setNote("");
    try {
      await fn();
      setNote(ok);
      router.refresh();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  const path = `/admin/submissions/${kind}/${row.id}`;

  return (
    <li className="rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[1.6rem] leading-tight font-medium">{config.title(row)}</h2>
          <p className="text-sm text-muted">Received {when(row.createdAt)}</p>
        </div>
        <Badge status={String(config.statusField ? row[config.statusField] : row.status)} />
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-[12rem_1fr]">
        {config.fields
          .filter((f) => row[f.key] !== null && row[f.key] !== undefined && row[f.key] !== "")
          .map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-muted">{f.label}</dt>
              <dd className={f.format === "long" ? "whitespace-pre-line" : ""}>
                {f.format === "bool" ? (row[f.key] ? "Yes" : "No") : f.format === "datetime" ? when(row[f.key]) : f.format === "enum" ? enumLabel(row[f.key]) : String(row[f.key])}
              </dd>
            </div>
          ))}
      </dl>

      {canWrite && (config.statusField || config.notes) ? (
        <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-[14rem_1fr]">
          {config.statusField ? (
            <label className="text-sm font-semibold">
              Status
              <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
                {config.statuses.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {config.notes ? (
            <label className="text-sm font-semibold">
              Notes (only visible here)
              <textarea rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} />
            </label>
          ) : null}
        </div>
      ) : null}

      {canWrite ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {config.statusField || config.notes ? (
            <button
              type="button"
              className={secondaryButton}
              disabled={busy}
              onClick={() =>
                act(
                  () => api("PATCH", path, { ...(config.statusField ? { [config.statusField]: status } : {}), ...(config.notes ? { notes: notes || null } : {}) }),
                  "Saved.",
                )
              }
            >
              Save
            </button>
          ) : null}
          {config.contacted ? (
            <button type="button" className={secondaryButton} disabled={busy} onClick={() => act(() => api("PATCH", path, { contacted: true, status: "IN_PROGRESS" }), "Marked as contacted today.")}>
              Contacted today
            </button>
          ) : null}
          <button
            type="button"
            className={dangerButton}
            disabled={busy}
            onClick={() => window.confirm("Delete this record permanently? Use this when someone asks for their data to be removed.") && act(() => api("DELETE", path), "Deleted.")}
          >
            Delete
          </button>
          {note ? (
            <p role="status" className="self-center text-sm">
              {note}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

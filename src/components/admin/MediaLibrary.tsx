"use client";

/* eslint-disable @next/next/no-img-element -- dashboard thumbnails */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { UploadButton, type MediaItem } from "./MediaPicker";
import { dangerButton, inputClass, secondaryButton } from "./ui";

const size = (b: number) => (b > 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);

export function MediaLibrary({ items, canDelete }: { items: MediaItem[]; canDelete: boolean }) {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <UploadButton onUploaded={() => router.refresh()} label="Upload an image" />
      <p className="text-sm text-muted">JPG, PNG, WebP, AVIF or GIF. Large photos are fine: the website resizes them for each screen.</p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((m) => (
          <MediaCard key={m.id} item={m} canDelete={canDelete} onChange={() => router.refresh()} />
        ))}
      </ul>
    </div>
  );
}

function MediaCard({ item, canDelete, onChange }: { item: MediaItem; canDelete: boolean; onChange: () => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const isStatic = item.driver === "STATIC";
  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setNote("");
    try {
      await fn();
      setNote(ok);
      onChange();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="overflow-hidden rounded-lg bg-white shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
      <img src={item.url} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
      <div className="space-y-2 p-4">
        <p className="truncate text-sm text-muted" title={item.originalName}>
          {item.originalName} · {item.width}×{item.height} · {size(item.sizeBytes)}
          {isStatic ? " · part of the website" : ""}
        </p>
        <label className="block text-sm font-semibold" htmlFor={`alt-${item.id}`}>
          Description
        </label>
        <textarea id={`alt-${item.id}`} rows={2} className={inputClass} value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButton} disabled={busy || alt === item.alt} onClick={() => act(() => api("PATCH", `/admin/media/${item.id}`, { alt }), "Saved.")}>
            Save
          </button>
          {canDelete && !isStatic ? (
            <button
              type="button"
              className={dangerButton}
              disabled={busy}
              onClick={() => window.confirm("Delete this image? It can't be undone.") && act(() => api("DELETE", `/admin/media/${item.id}`), "Deleted.")}
            >
              Delete
            </button>
          ) : null}
        </div>
        {note ? (
          <p role="status" className="text-sm">
            {note}
          </p>
        ) : null}
      </div>
    </li>
  );
}

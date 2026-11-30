"use client";

/* eslint-disable @next/next/no-img-element -- dashboard thumbnails; the public site uses next/image */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { primaryButton, secondaryButton } from "./ui";

export type MediaItem = {
  id: string;
  url: string;
  driver: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  createdAt: string;
};

/** Upload one image. Returns the stored media record. */
export async function uploadImage(file: File, alt = ""): Promise<MediaItem> {
  const form = new FormData();
  form.append("file", file);
  form.append("alt", alt);
  const res = await api<{ media: MediaItem }>("POST", "/admin/media", form);
  return res.media;
}

export function UploadButton({ onUploaded, label = "Upload an image" }: { onUploaded: (m: MediaItem) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="sr-only"
        tabIndex={-1}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError("");
          try {
            onUploaded(await uploadImage(file));
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "The upload failed. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      />
      <button type="button" className={secondaryButton} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : label}
      </button>
      {error ? (
        <span role="alert" className="mt-1 text-sm font-medium text-red-800">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** A dialog listing the media library, with search and upload. */
export function MediaPicker({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (m: MediaItem) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    try {
      const res = await api<{ items: MediaItem[] }>("GET", `/admin/media?pageSize=60${query ? `&q=${encodeURIComponent(query)}` : ""}`);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void load("");
    }
    if (!open && d.open) d.close();
  }, [open, load]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-lg bg-white p-0 shadow-2xl backdrop:bg-navy-950/60"
      aria-label="Choose an image"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
        <h2 className="mr-auto font-display text-2xl font-medium">Choose an image</h2>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), load(q))}
          placeholder="Search by name or description"
          aria-label="Search images"
          className="rounded-md border border-navy-800/20 px-3 py-2 text-[0.9375rem]"
        />
        <UploadButton
          onUploaded={(m) => {
            onSelect(m);
            onClose();
          }}
        />
        <button type="button" className={secondaryButton} onClick={onClose}>
          Close
        </button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-5">
        {loading ? <p className="text-muted">Loading…</p> : null}
        {!loading && !items.length ? <p className="text-muted">No images yet. Upload one to get started.</p> : null}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => {
                  onSelect(m);
                  onClose();
                }}
                className="group block w-full overflow-hidden rounded-md border border-line text-left focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                <img src={m.url} alt="" className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-[1.03]" loading="lazy" />
                <span className="block truncate px-2 py-1.5 text-sm text-muted">{m.alt || m.originalName}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

/** A form field holding one image id, with preview, choose and remove. */
export function ImageField({
  id,
  value,
  preview,
  onChange,
}: {
  id: string;
  value: string | null;
  preview: MediaItem | null;
  onChange: (id: string | null, media: MediaItem | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div id={id} className="mt-1.5 flex flex-wrap items-center gap-4">
      {value && preview ? (
        <img src={preview.url} alt={preview.alt || ""} className="h-24 w-32 rounded-md border border-line object-cover" />
      ) : (
        <span className="flex h-24 w-32 items-center justify-center rounded-md border border-dashed border-navy-800/25 text-sm text-muted">
          No image
        </span>
      )}
      <span className="flex flex-wrap gap-2">
        <button type="button" className={primaryButton} onClick={() => setOpen(true)}>
          {value ? "Change" : "Choose"}
        </button>
        {value ? (
          <button type="button" className={secondaryButton} onClick={() => onChange(null, null)}>
            Remove
          </button>
        ) : null}
      </span>
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(m) => onChange(m.id, m)} />
    </div>
  );
}

"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { imageKey, resolveImage, type ImageRef } from "@/content/images";

type GalleryPhoto = { image: ImageRef; alt: string };

/** Spans for a varied, editorial grid: a repeating rhythm of wide, tall and regular frames. */
const rhythm = [
  "sm:col-span-4 sm:row-span-2",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-3 sm:row-span-2",
  "sm:col-span-3 sm:row-span-2",
  "sm:col-span-2 sm:row-span-2",
  "sm:col-span-4 sm:row-span-2",
];

export function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const [active, setActive] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    setActive(null);
    lastTrigger.current?.focus();
  }, []);
  const step = useCallback(
    (d: number) => setActive((i) => (i === null ? i : (i + d + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (active === null) return;
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [active, close, step]);

  const current = active === null ? null : photos[active];
  const info = current ? resolveImage(current.image) : null;

  return (
    <>
      <ul className="grid auto-rows-[15rem] grid-cols-1 gap-3 sm:auto-rows-[11rem] sm:grid-cols-6 lg:auto-rows-[13rem] lg:gap-4">
        {photos.map((p, i) => (
          <li key={imageKey(p.image)} className={`reveal-image relative overflow-hidden ${
              i === photos.length - 1 && i % rhythm.length === 5 ? "sm:col-span-6 sm:row-span-2" : rhythm[i % rhythm.length]
            }`}>
            <button
              type="button"
              onClick={(e) => {
                lastTrigger.current = e.currentTarget;
                setActive(i);
              }}
              className="group absolute inset-0 block cursor-zoom-in"
              aria-label={`View larger: ${p.alt}`}
            >
              <Image
                src={resolveImage(p.image)?.src ?? ""}
                alt={p.alt}
                fill
                sizes="(min-width:1024px) 45vw, (min-width:640px) 60vw, 100vw"
                className="photo-grade object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
              />
              <span className="absolute inset-0 bg-navy-950/0 transition-colors duration-500 group-hover:bg-navy-950/15" />
            </button>
          </li>
        ))}
      </ul>

      {current && info ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          className="page-enter fixed inset-0 z-50 flex flex-col bg-navy-950/97 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div className="flex items-center justify-between px-5 py-4 text-sm text-white/70 sm:px-8">
            <span className="lining-nums tabular-nums">
              {(active ?? 0) + 1} / {photos.length}
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="rounded-full border border-white/40 px-4 py-2 text-white transition-colors hover:bg-white/10"
            >
              Close
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={(e) => e.target === e.currentTarget && close()}>
            <Image
              key={imageKey(current.image)}
              src={info.src}
              alt={current.alt}
              width={info.width}
              height={info.height}
              sizes="90vw"
              className="page-enter max-h-full w-auto object-contain"
            />
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute left-3 hidden size-12 items-center justify-center rounded-full border border-white/30 text-white hover:bg-white/10 sm:flex"
            >
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute right-3 hidden size-12 items-center justify-center rounded-full border border-white/30 text-white hover:bg-white/10 sm:flex"
            >
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <p className="max-w-2xl font-display text-xl text-white/85 italic">{current.alt}</p>
            <div className="flex gap-2 sm:hidden">
              <button type="button" onClick={() => step(-1)} className="rounded-full border border-white/30 px-4 py-2 text-white">
                Previous
              </button>
              <button type="button" onClick={() => step(1)} className="rounded-full border border-white/30 px-4 py-2 text-white">
                Next
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

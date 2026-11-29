"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export type Slide = { src: string; alt: string; position?: string };

const HOLD_MS = 7000; // time each photograph stays on screen
const FADE_MS = 2200; // crossfade duration

/**
 * Full-bleed background photographs that crossfade slowly behind the hero
 * text. Only the first image loads with the page; the rest load once it is
 * idle. Visitors who prefer reduced motion see the first photo only, and
 * everyone can pause the sequence.
 */
export function HeroSlideshow({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loadRest, setLoadRest] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    const raf = requestAnimationFrame(sync);
    mq.addEventListener("change", sync);
    const t = window.setTimeout(() => setLoadRest(true), 1200);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", sync);
      window.clearTimeout(t);
    };
  }, []);

  const running = !paused && !reduced && loadRest && slides.length > 1;

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), HOLD_MS);
    return () => window.clearInterval(t);
  }, [running, slides.length]);

  return (
    <>
      <div className="absolute inset-0 -z-20 bg-navy-950" aria-hidden="true">
        {slides.map((slide, i) =>
          i === 0 || loadRest ? (
            <div
              key={slide.src}
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{ opacity: i === index ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
            >
              <Image
                src={slide.src}
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                quality={80}
                className={`photo-grade object-cover ${slide.position ?? "object-center"}`}
              />
            </div>
          ) : null,
        )}
      </div>

      {/* Overlays: an even wash on small screens (text spans the width), a left-weighted wash on wide
          screens, and soft top and bottom shading */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy-950/45 lg:bg-transparent" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/90 via-navy-950/55 to-navy-950/10" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-transparent to-navy-950/45" />

      {/* Slide position and pause control */}
      {slides.length > 1 ? (
        <div className="absolute right-5 bottom-8 z-10 flex items-center gap-4 sm:right-8 lg:right-12">
          <ol className="flex items-center gap-2" aria-label="Photographs">
            {slides.map((s, i) => (
              <li key={s.src}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show photo ${i + 1}: ${s.alt}`}
                  aria-current={i === index ? "true" : undefined}
                  className="group flex h-6 items-center"
                >
                  <span
                    className={`block h-px transition-all duration-700 ${i === index ? "w-10 bg-gold-300" : "w-5 bg-white/45 group-hover:bg-white/80"}`}
                  />
                </button>
              </li>
            ))}
          </ol>
          {!reduced ? (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="flex size-9 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:border-white hover:bg-white/10"
              aria-label={paused ? "Play the background photos" : "Pause the background photos"}
            >
              {paused ? (
                <svg viewBox="0 0 12 12" className="ml-0.5 size-3" aria-hidden="true">
                  <path d="M2 1l9 5-9 5z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                  <path d="M2.5 1h2.5v10H2.5zM7 1h2.5v10H7z" fill="currentColor" />
                </svg>
              )}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";

/**
 * Google Maps loads only after the visitor asks for it, because the embed
 * sets third-party cookies. Until then a static panel and a direct link show.
 */
export function MapEmbed({ embedUrl, linkUrl, address }: { embedUrl: string; linkUrl: string; address: string }) {
  const [show, setShow] = useState(false);

  if (show) {
    return (
      <iframe
        title={`Map showing ${address}`}
        src={embedUrl}
        className="aspect-[4/3] w-full border-0 sm:aspect-[16/9]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }

  return (
    <div className="flex aspect-[4/3] w-full flex-col items-start justify-end gap-4 bg-navy-100 bg-[radial-gradient(circle_at_70%_35%,rgba(201,162,77,0.35),transparent_45%)] p-6 sm:aspect-[16/9] sm:p-8">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setShow(true)}
          className="min-h-11 rounded-sm bg-navy-800 px-5 text-[0.9375rem] font-semibold text-white hover:bg-navy-900"
        >
          Show map
        </button>
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-sm border border-navy-800 px-5 text-[0.9375rem] font-semibold text-navy-800 no-underline hover:bg-white"
        >
          Get directions in Google Maps
        </a>
      </div>
      <p className="text-sm text-muted">Showing the map loads content from Google, which may set cookies.</p>
    </div>
  );
}

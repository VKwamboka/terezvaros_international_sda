# Terézváros International SDA Church — website

The public website and (from Phase 2) the admin platform for Terézváros International SDA Church, Budapest.

Built with Next.js 16 (App Router, TypeScript, Cache Components), Tailwind CSS 4 and self-hosted fonts. Supabase, Resend and Cloudflare Turnstile are added in Phase 2.

## Status: Phase 1 complete

Phase 1 covers project setup, the design system and every public page. It does not yet include the database, admin login or sending forms.

| Done in Phase 1 | Comes later |
| --- | --- |
| All public pages: Home, About, Plan Your Visit, Events and event pages, Sabbath programme with archive and A4 print view, Sermons, News, Daily verse and archive, Ministries, Photos, Testimonies, Prayer request, Join our community, Contact, Privacy, 404 | Phase 2: database, admin login, forms that actually send |
| Forms with browser validation (Join has the student/working conditional fields) | Phase 2: spam protection, rate limiting, confirmation emails |
| Content layer with confirmed church facts and clearly marked samples | Phase 4: content edited from the dashboard |
| SEO: per-page titles and descriptions, canonical URLs, Open Graph, `sitemap.xml`, `robots.txt`, Church, Event, FAQ and BlogPosting structured data | Phase 5: Search Console, Lighthouse tuning |
| Security headers, click-to-load Google Maps, no cookies | Phase 5: Content-Security-Policy |

## Run it locally

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm run build && npm start   # production build
npm run lint
```

## Where things live

```
src/
  app/                 one folder per page (App Router)
  components/          shared UI: header, footer, programme, forms, map, photo
  content/             church facts and sample content (Phase 1 data source)
    site.ts            name, address, service times, email, social links, giving details
    programmes.ts      Sabbath programmes (sample: 29 August 2026 bulletin)
    events.ts          Sabbath worship and online Vespers (weekly)
    library.ts         verses, posts, ministries, leaders, beliefs, FAQs, photo albums
  lib/
    content.ts         the ONLY way pages read content; swapped to Supabase in Phase 4
    dates.ts           Budapest-time date helpers
    seo.ts             metadata and structured-data helpers
public/
  images/              church photos, converted to WebP (max 1800 px)
  fonts/               Source Serif 4 and Figtree (latin + latin-ext for Hungarian)
```

## Placeholders

Anything the church hasn't confirmed shows as a dashed gold label in the page, so it can't be mistaken for a fact. Current placeholders:

- Mission and vision statements, church history (About, Home)
- Leaders' names (shown only once each person agrees)
- Ministry meeting times and contact people
- Official phone / WhatsApp number (the WhatsApp button stays hidden until it is set in `site.ts`)
- Public Google Meet link for Vespers (`events.ts`)
- Exact map coordinates (`site.geo`, used in structured data)

Samples are labelled too: the 29 August programme, the welcome article and the four KJV verses.

## Brand

- Colours come from the church's own material: navy and gold from the Vespers poster, the bulletin's paper colour `#FAF7F2`, and the pale oak of the worship hall. Tokens are in `src/app/globals.css`.
- Type: Cormorant Garamond for display headings, quotations and the daily verse; Figtree for body text and interface; Great Vibes (script, after the Vespers poster) for a few short greetings only.
- Motion: the homepage hero crossfades five photographs (7 s each, 2.2 s fade) with a pause control; scroll reveals use CSS scroll-driven animations (no JavaScript). Everything is switched off for visitors who prefer reduced motion. Hero photos are set in `src/app/page.tsx` (`heroSlides`).
- The Seventh-day Adventist symbol in `public/brand/sda-symbol-white.png` and `sda-symbol-navy.png` is extracted from the church's own Vespers poster. Replace both with the official files from identity.adventist.org (same names) before launch; nothing else needs to change.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Full site address, used for canonical URLs, the sitemap and structured data |
| `NEXT_PUBLIC_SITE_INDEXING` | Set to `true` only at launch on the final domain. Until then every page is `noindex` and `robots.txt` blocks crawlers |

Phase 2 adds the Supabase, Resend and Turnstile keys. Server-side keys never use the `NEXT_PUBLIC_` prefix.

## Deploying (preview)

1. Create a GitHub organisation and a Vercel account with the church Gmail, then push this repository there.
2. Import the repository in Vercel, set `NEXT_PUBLIC_SITE_URL` to the Vercel address and leave `NEXT_PUBLIC_SITE_INDEXING` unset.
3. Every push to `main` redeploys automatically.

## Photos

The photos supplied by the church are cleared for use. To add one, convert it to WebP (max 1800 px wide), put it in `public/images/`, and add its width and height to `src/content/image-meta.json`. From Phase 4 admins upload photos in the dashboard and this happens automatically.

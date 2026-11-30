# Terézváros International SDA Church — website

The public website and content dashboard for Terézváros International SDA Church, Budapest.

The repository has two parts that deploy separately:

| Part | Folder | Stack |
| --- | --- | --- |
| Website and dashboard | `/` (repository root) | Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4 |
| Church API | [`backend/`](backend/README.md) | Node.js, Express 5, TypeScript, Prisma 7, PostgreSQL, Zod |

The website never touches the database. Everything goes through the API:
- **Content** is read server-side, cached, and refreshed when someone publishes.
- **Form submissions** are sent server-side, with the visitor's IP passed on for rate limiting.
- **The dashboard** runs in the browser. It calls `/api/v1/*` on the website's own domain, which forwards to the API, so the sign-in cookie stays first-party.

```
browser ──▶ website (Next.js) ──/api/v1/*, /media/*──▶ API (Express) ──▶ PostgreSQL
                    ▲                                        │
                    └──── /internal/revalidate (after edits) ┘          files ──▶ disk or S3/R2
```

## Status

| Done | Not yet |
| --- | --- |
| Every public page, design system, SEO, structured data, security headers | Sign-in second factor (TOTP) for administrators |
| Church API: PostgreSQL schema and migrations, sessions, roles (admin, editor), CSRF, rate limits, audit log | Sending newsletters (subscribers are collected with double opt-in) |
| Dashboard: announcements, events (posters, cancel/complete), Sabbath programmes, sermons, news, ministries, gallery albums, daily verses, FAQs, beliefs, leaders, church details, media library, users, activity log | Data export (CSV) for the inbox |
| Forms that save with consent records and send emails: join, contact, prayer, testimony, visitor follow-up, newsletter | Church-management modules (members, attendance, groups, finances, volunteers, reports) |
| Publish scheduling, archive, moderation of testimonies | |

If `API_URL` is not set, the website runs on the sample content bundled in `src/content/`. The forms then ask people to email instead, and the dashboard shows that it isn't connected.

## Run it locally

You need Node.js 22.18 or later and PostgreSQL 14 or later. Start the API first; see [backend/README.md](backend/README.md).

```bash
npm install
cp .env.example .env.local     # set API_URL and INTERNAL_API_KEY (the same value as in backend/.env)
npm run dev                    # http://localhost:3000, dashboard at /admin
npm run build && npm start     # production build
npm run lint
```

## Where things live

```
src/
  app/                   one folder per page (App Router)
    admin/               the dashboard: (auth) sign-in pages, (dashboard) everything behind sign-in
    actions/forms.ts     server actions for the public forms; they call the API
    internal/revalidate  the API calls this after content changes
  components/            shared UI: header, footer, programme, forms, map, photo
    admin/               dashboard UI; resources.ts describes every editable content type
  content/               church facts and sample content: the fallback and the seed source
  lib/
    content.ts           the ONLY way pages read content (API, with bundled fallback)
    api/                 the single API client (server, browser, session)
    dates.ts             Budapest-time date helpers
    seo.ts               metadata and structured-data helpers
backend/                 the church API (own package, tests and docs)
public/
  images/                church photos (WebP, max 1800 px); registered as media by the API seed
  fonts/                 self-hosted fonts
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

Website variables are listed in `.env.example` and API variables in `backend/.env.example`. Secrets never use the `NEXT_PUBLIC_` prefix.

| Website variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Full site address, used for canonical URLs, the sitemap and structured data |
| `NEXT_PUBLIC_SITE_INDEXING` | Set to `true` only at launch on the final domain. Until then every page is `noindex` and `robots.txt` blocks crawlers. |
| `API_URL` | The API's address, server-side only |
| `INTERNAL_API_KEY` | Shared secret with the API (for form submissions and page refreshes) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key for the forms |
| `MEDIA_PUBLIC_BASE_URL` | Only when uploads are served from a bucket or CDN |

## Deploying

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Every account (GitHub, hosting, database, storage, email, domain) is opened with the church's communications Gmail, so the church owns everything.

## Photos

The photos supplied by the church are cleared for use. To add one, convert it to WebP (max 1800 px wide), put it in `public/images/`, and add its width and height to `src/content/image-meta.json`. Admins can also upload photos in the dashboard (Media library); those are stored by the API and need no code change.

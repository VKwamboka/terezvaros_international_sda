# Church API

The REST API and CMS backend for the Terézváros International SDA Church website. The website talks to it over HTTP and has no other access to the database.

**Stack:** Node.js 22, Express 5, TypeScript, Prisma 7 (with the `pg` driver adapter), PostgreSQL, Zod and Argon2id.

## Run it locally

You need Node.js 22.18 or later and PostgreSQL 14 or later.

```bash
cd backend
npm install                      # also generates the Prisma client
cp .env.example .env             # fill in DATABASE_URL, HASH_SECRET, INTERNAL_API_KEY
npm run db:migrate               # create the tables
npm run db:seed                  # roles, settings, existing photos and the site's current content
npm run admin:create -- --email you@example.com --name "Your Name"
npm run dev                      # http://localhost:4000
```

`admin:create` prints a one-time link. Open it to choose a password. No password is ever stored in env files or typed on the command line.

Then start the website from the repository root, with `API_URL=http://localhost:4000` and the same `INTERNAL_API_KEY` in `.env.local`. Run `npm run dev` there and sign in at <http://localhost:3000/admin>.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Runs the API from source with auto-reload (Node's built-in TypeScript support). |
| `npm run build` / `npm start` | Compiles to `dist/` and runs the compiled API (production). |
| `npm run typecheck` | Checks types without building. |
| `npm test` | Runs the integration tests against a real PostgreSQL database (see Tests below). |
| `npm run db:migrate:dev` | Creates a new migration after you change `prisma/schema.prisma` (development only). |
| `npm run db:migrate` | Applies pending migrations (production and CI). |
| `npm run db:seed` | Seeds roles, settings and content. Safe to run again: it never overwrites edits. |
| `npm run admin:create` | Creates a dashboard user and prints their invitation link. Add `--role editor` for an editor. |
| `npm run retention` | Deletes data past its retention period. Schedule it daily. |

### Tests

The tests empty the database they run against, so they refuse to run unless the database name ends in `_test`.

```bash
createdb church_test
cp .env.test.example .env.test         # point DATABASE_URL at church_test
DATABASE_URL=postgresql://…/church_test npx prisma migrate deploy
npm test
```

The 40 tests cover:
- **Sign-in:** cookie flags, identical answers for wrong passwords and unknown accounts, lockout, logout, idle timeout.
- **CSRF and origin checks.**
- **Invitations and passwords:** single-use links, no public registration, the last administrator can't be removed, a password change signs out other sessions.
- **Permissions:** what editors and administrators can each do.
- **Publishing:** drafts, schedules and expiry, event cancellation, programme items and transaction rollback.
- **Forms:** consent records, honeypot, per-IP rate limits, duplicate sign-ups, testimony moderation, newsletter double opt-in.
- **Media:** real images only, files kept outside the database, images in use can't be deleted.

## How it's organised

```
prisma/
  schema.prisma            the data model (documented inline)
  migrations/              SQL migrations, applied in order
scripts/                   seed, admin:create, retention
src/
  app.ts                   route map and middleware order
  server.ts                starts the HTTP server, graceful shutdown
  config/env.ts            every setting, validated at start-up
  middleware/              request context, sessions, CSRF, permission checks, errors
  lib/                     dates (Europe/Budapest), email, rate limits, audit log, Turnstile
  modules/
    auth/                  sign-in, sessions, passwords, invitations, roles and permissions
    users/                 inviting users and changing roles
    content/               admin CRUD (one definition per content type) and public read endpoints
    media/                 uploads and storage drivers (local disk or S3-compatible)
    forms/                 public form submissions
    submissions/           admin access to form submissions
    settings/              contact details, service times, social links, giving
    overview/              dashboard counts and activity log
tests/                     integration tests (node:test against a real database)
```

### Adding future church-management modules

Members, attendance, groups, finances, prayer teams, volunteers, reports and notifications each get:
- their own Prisma models;
- a folder in `src/modules/`;
- new permission strings in `modules/auth/permissions.ts`;
- a router mounted under `/api/v1/admin/<module>`.

New roles (for example clerk or treasurer) are database rows that list permissions, so adding one needs no code change.

## Security

- **Passwords:** hashed with Argon2id (19 MiB, 2 iterations, the OWASP baseline).
  - After five failed attempts the account locks for 15 minutes. Sign-in is also rate-limited per IP and per email.
  - A wrong password and an unknown account get the same answer.
- **Sessions:** a random 256-bit token sits in an `HttpOnly`, `SameSite=Lax` cookie. It is `Secure` and uses the `__Host-` prefix in production. The database stores only the token's SHA-256 hash.
  - Sessions expire after 12 hours, or after 2 hours idle.
  - Changing a password, a role or deactivating an account signs that user out everywhere.
- **CSRF:** every state-changing request must come from one of the site's own origins. Signed-in requests must also send the session's token in `X-CSRF-Token`.
- **No public registration:** administrators invite people. Invitation links last 7 days and reset links 1 hour; both are single-use.
- **Permissions (RBAC):** every admin route checks a named permission.
  - Editors manage content and media only.
  - Personal data from the forms, users, settings and the activity log are for administrators.
- **Public endpoints:** only published content inside its publish window. They never return personal data, emails or internal fields.
- **Rate limits:** counted in Postgres, so they hold across several API instances. IP addresses are stored only as keyed hashes.
- **Uploads:** only real JPG, PNG, WebP, AVIF and GIF images are accepted. The type is read from the file's bytes, not its name. Uploads get random names, and the size limit is set by `MAX_UPLOAD_MB`.
- **Audit log:** every change is recorded in the same transaction as the change. It never includes the content of personal messages.
- **Secrets:** all of them come from the environment. The API refuses to start if a secret is missing or shorter than 32 characters.

## Data model

All primary keys are UUIDs, all tables have timestamps, and the main query paths are indexed. Full detail is in `prisma/schema.prisma`.

- **People and access:** `users`, `roles`, `role_permissions`, `user_roles`, `sessions`, `auth_tokens`
- **Content:** `announcements`, `events`, `sabbath_programmes`, `programme_items`, `programme_announcements`, `sermons`, `ministries`, `posts`, `verses`, `faqs`, `beliefs`, `leaders`, `albums`, `album_photos`, `site_settings`
  - Publishable content has `status` (`DRAFT`, `PUBLISHED` or `ARCHIVED`) plus `publish_at` and `unpublish_at` for scheduling.
  - Events also have a `state`: `SCHEDULED`, `COMPLETED` or `CANCELLED`, with an optional note.
- **Media:** `media` holds metadata only: storage driver, key, type, size, dimensions and alt text.
  - The photos already on the website are registered with the `STATIC` driver and stay in `public/images`.
- **Forms:** `community_registrations`, `visitor_followups`, `prayer_requests`, `testimonies`, `contact_messages`, `newsletter_subscribers`, and `consents` (the exact wording each person agreed to)
- **Operations:** `audit_log`, `rate_limits`

## API reference

All endpoints return JSON. Errors look like this:

```json
{ "error": { "code": "invalid_request", "message": "Please check the highlighted fields.", "fields": { "title": "Title is required." } } }
```

### Public: no sign-in, published content only

| Method and path | Returns |
| --- | --- |
| `GET /health` | `{ ok: true }` when the API and database respond |
| `GET /api/v1/public/site` | Church name, address, contact details, service times, social links, giving |
| `GET /api/v1/public/announcements` | Live announcements, pinned first |
| `GET /api/v1/public/events` · `/events/:slug` | Events (weekly series and one-off), with state and poster |
| `GET /api/v1/public/programmes` · `/programmes/:date` | Sabbath programmes with items and announcements |
| `GET /api/v1/public/sermons` | Sermon archive |
| `GET /api/v1/public/posts` · `/posts/:slug` | News articles |
| `GET /api/v1/public/ministries` · `/leaders` · `/faqs` · `/beliefs` · `/albums` · `/verses` · `/testimonies` | The smaller collections. Verses only up to today; leaders only those who agreed; testimonies only approved ones. |
| `GET /media/*` | Uploaded files (local storage driver) |

### Forms

Called by the website's server, which adds the internal key and the visitor's IP. Browsers may also call them directly from the site's own origin.

| Method and path | Body |
| --- | --- |
| `POST /api/v1/forms/join` | `full_name, email, phone, status (student/working), institution?, workplace?, country?, contact_method?, ministry_interests?, source?, consent` |
| `POST /api/v1/forms/contact` | `name, email, subject?, message, consent` |
| `POST /api/v1/forms/prayer` | `name?, contact?, request, share?, consent` |
| `POST /api/v1/forms/testimony` | `name, email, display (full/first/anonymous), text, consent` |
| `POST /api/v1/forms/followup` | `name, contact, message?, consent` |
| `POST /api/v1/forms/newsletter` | `email` |
| `POST /api/v1/forms/newsletter/confirm` · `/newsletter/unsubscribe` | `token` (from the email link) |

Every form also accepts `cf-turnstile-response` (or `turnstileToken`) and the hidden honeypot field `website`.

### Authentication

| Method and path | Notes |
| --- | --- |
| `POST /api/v1/auth/login` | `{ email, password }`. Sets the session cookie and returns `{ csrfToken }`. |
| `GET /api/v1/auth/session` | `{ user: { id, email, name, roles, permissions }, csrfToken }`, or 401 |
| `POST /api/v1/auth/logout` | Ends the session |
| `POST /api/v1/auth/password/forgot` | `{ email }`. Always answers the same way. |
| `POST /api/v1/auth/password/reset` | `{ token, password }` |
| `POST /api/v1/auth/invite/accept` | `{ token, password }` |
| `POST /api/v1/auth/password/change` | `{ currentPassword, newPassword }` (signed in) |

### Dashboard: signed in, with `X-CSRF-Token` on writes

| Method and path | Permission |
| --- | --- |
| `GET /api/v1/admin/overview` | signed in |
| `GET /api/v1/admin/content/:type?status=&q=&page=&pageSize=` | `content:read` |
| `GET /api/v1/admin/content/:type/:id` | `content:read` |
| `POST /api/v1/admin/content/:type` · `PUT …/:id` | `content:write`, plus `content:publish` for anything that is or becomes public |
| `POST …/:id/publish` (`{ publishNow? }`) · `/unpublish` · `/archive` | `content:publish` |
| `POST /api/v1/admin/content/events/:id/state` (`{ state, note? }`) | `content:publish` |
| `DELETE /api/v1/admin/content/:type/:id` | `content:delete` |
| `GET /api/v1/admin/media` · `POST` (multipart `file`, `alt`) · `PATCH /:id` · `DELETE /:id` | `content:read` / `media:write` / `media:delete` |
| `GET /api/v1/admin/settings` · `PUT /settings/:key` (`{ value }`) | `content:read` / `settings:write` |
| `GET /api/v1/admin/submissions/:kind` · `GET /:kind/:id` | `submissions:read` |
| `PATCH /api/v1/admin/submissions/:kind/:id` · `DELETE …` | `submissions:write` (testimonies: `testimonies:moderate`) |
| `GET /api/v1/admin/users` · `/users/roles` · `POST /users` · `PATCH /users/:id` · `POST /users/:id/invite` | `users:manage` |
| `GET /api/v1/admin/audit` | `audit:read` |

**Content types:** `announcements`, `events`, `programmes`, `sermons`, `ministries`, `posts`, `verses`, `faqs`, `beliefs`, `leaders`, `albums`.

**Submission kinds:** `registrations`, `followups`, `prayers`, `messages`, `testimonies`, `subscribers`.

**Setting keys:** `church`, `address`, `contact`, `services`, `social`, `giving`.

Dates and times in admin forms are Budapest local time (`YYYY-MM-DDTHH:MM`). The API stores them as instants and converts them back.

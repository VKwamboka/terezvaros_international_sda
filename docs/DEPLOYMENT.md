# Deployment

The website and the API are deployed separately. Every account below should be opened with the church communications department's Gmail, with two-factor sign-in turned on, so the church owns its domain, code, database and hosting. No essential service should depend on a developer's personal account.

## What you need

| Piece | Suggested service | Free tier is enough? |
| --- | --- | --- |
| Code | GitHub organisation owned by the church | Yes |
| Website (Next.js) | Vercel, or the same host as the API | Yes |
| API (Express) | Render, Railway or Fly.io: a long-running Node service, not serverless functions | Render's free tier sleeps when idle. The paid starter tier (about US$7 a month) avoids slow first requests. |
| PostgreSQL | Neon, or the host's managed Postgres (EU region) | Yes |
| Uploaded media | Cloudflare R2 (S3-compatible, no download fees), or a persistent disk on the API host | Yes |
| Email | Resend, with the church's domain verified | Yes |
| Spam protection | Cloudflare Turnstile | Yes |

## Steps

1. **Database.** Create a PostgreSQL database in an EU region and copy its connection string.
2. **Media storage.** Either:
   - create an R2 bucket with public access or a custom domain, plus an API token, and set `MEDIA_DRIVER=s3` with the `S3_*` variables and `MEDIA_PUBLIC_BASE_URL`; or
   - keep `MEDIA_DRIVER=local` with a persistent disk mounted at `MEDIA_LOCAL_DIR`.
3. **API.** Create a web service from the repository with root directory `backend`.
   - Build command: `npm ci && npm run build && npm run db:migrate`
   - Start command: `npm start`
   - Health check: `/health`
   - Set the variables from `backend/.env.example`:
     - `NODE_ENV=production`
     - `APP_ORIGIN` = the website's address
     - fresh random values for `HASH_SECRET` and `INTERNAL_API_KEY` (`openssl rand -base64 48`)
     - `REVALIDATE_URL` = `https://<website>/internal/revalidate`
4. **First run, once.** From the host's shell, run `npm run db:seed`, then `npm run admin:create -- --email <comms gmail> --name "<name>"`. Open the printed link to set the password.
5. **Daily retention job.** Add a cron job on the host that runs `npm run retention` once a day.
6. **Website.** Import the repository on Vercel (root directory `/`). Set:
   - `API_URL` = the API's address
   - `INTERNAL_API_KEY` = the same value as the API
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and `MEDIA_PUBLIC_BASE_URL` if you use R2
7. **Proxies.** If the website's host forwards `/api/v1` to the API (it does with the rewrites in `next.config.ts`), set `TRUST_PROXY=2` on the API, so rate limits see the visitor's real IP.
8. **Launch.** Point the domain at the website and set `NEXT_PUBLIC_SITE_INDEXING=true`.

## Backups

Neon and the hosts' managed Postgres keep point-in-time backups. Download a `pg_dump` before any major change as well. If you use the local driver, back up the media folder or bucket alongside the database: the database only holds file names.

## Moving data from Supabase

The Supabase version (Phase 2) was never used with real data, so there is nothing to migrate.

If a Supabase database with real submissions ever turns up:
1. Export each table with `pg_dump --data-only`.
2. Map the columns to the tables in `backend/prisma/schema.prisma`. The names match, apart from enum values, which are upper-case here.
3. Check the counts.
4. Only delete the Supabase project after the new site has been checked.

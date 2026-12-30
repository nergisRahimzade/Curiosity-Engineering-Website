<!-- Backend 10: hosting guide. Settings come from the Vercel and Supabase finish plan (Dec 24, 2026). -->
# Hosting on Vercel

Vercel builds the site from GitHub and runs it.

| | Preview | Production |
| --- | --- | --- |
| Made from | Pull requests and `main` | The `production` branch |
| Database and files | `ce-club-dev` | `ce-club-prod` |
| Who sees it | Anyone with the link | Everyone |

**Only the project lead changes the `production` branch.** Everyone else merges into `main`.

## Settings

Vercel → the project → **Settings → Environment Variables**. Each value is saved for Preview or for Production, never both.

| Name | Preview | Production |
| --- | --- | --- |
| `DATABASE_URL`, `DIRECT_URL` | From `ce-club-dev` | From `ce-club-prod` |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | From `ce-club-dev` | From `ce-club-prod` |
| `JWT_SECRET`, `CRON_SECRET` | Its own random values | Different random values |
| `EMAIL_DRY_RUN` | `true` | **Never add it.** Reminders would be marked as sent while nobody gets them |
| `RESEND_API_KEY`, `EMAIL_FROM` | Not needed | Needed for reminders: [Email](email.md) |

Don't add any `SEED_*` value. Seeding only runs from a computer.

A changed setting only takes effect after the next deploy.

## What a deploy does

`vercel.json` holds the build command:

1. `prisma generate` makes the database code.
2. **Production only:** `prisma migrate deploy` updates the live database's tables.
3. `next build` builds the site.

If a step fails, the version that was live before stays up.

## Go live

1. Check that the preview of `main` works.
2. If the change has a migration, [make a backup](backups.md) first.
3. The project lead opens a pull request from `main` into `production` and merges it.
4. In Vercel → **Deployments**, wait for **Ready**. The build log should show the migrations.
5. Open the live site, log in and open a page with a photo.

## If a release breaks the site

Vercel → **Deployments** → the last good one → **Instant Rollback**. This brings back the old code, **not** the old database, so tell the project lead if the release had a migration.

## Daily reminders

`vercel.json` calls `/api/cron/reminders` once a day at 16:00 UTC. That's in the 8 AM hour in California in winter and 9 AM in summer. It only runs on production.

- See whether it worked: Vercel → **Settings → Cron Jobs** → **View Logs**.
- Reminders need an email domain the club controls. Without one, remove the `crons` line from `vercel.json`.

## Limits of the free plan

- One run a day for the reminder job.
- Requests over 4.5 MB are refused, so uploads stop at 4 MB.
- The site must stay non-commercial, and the GitHub repo must stay public.

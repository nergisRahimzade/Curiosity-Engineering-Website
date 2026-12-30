# Handoff — Backend 3: First Vercel preview

**Branch:** `backend-3-vercel-preview` (from `main` @ `328de19`)
**Plan task:** "Get the first Vercel preview deployment working" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress (what's left: the preview test on the PR, and a teammate's PR getting a preview)

## What's done

- `vercel.json` (new): region `sfo1` and the build command from the plan.
  - `npx prisma generate` runs on every build, because the Prisma client is git-ignored.
  - `npx prisma migrate deploy` runs only when `VERCEL_ENV` is `production`, so previews never
    change the database's tables.
- `.env.example`: the `CRON_SECRET` comment now says Vercel Cron instead of the Azure Functions timer.
- `AGENTS.md`: the hosting and database decisions now say Vercel and Supabase, as the Dec 24 plan
  decided. The block at the end is written by `next dev` and is committed so the tree stays clean.
- Vercel project imported from GitHub. Preview environment variables are set. Production ones are
  left empty until Backend 7.

## Setup

Vercel → Settings → Environment Variables, **Preview** only (names only here, never values):
`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CRON_SECRET`, `EMAIL_DRY_RUN=true`, `SUPABASE_URL`,
`SUPABASE_SECRET_KEY`. Preview `JWT_SECRET` and `CRON_SECRET` are new values, not anyone's local ones.
No `SEED_*` values: seeding only runs from a computer.

Vercel Authentication (Settings → Deployment Protection) is off, so teammates without a Vercel
account can open preview links. Previews only use the dev database, which holds sample data.

## Decisions to check with the team

- Region `sfo1` follows the plan. The Supabase projects are in Oregon (us-west-2), and Vercel's
  `pdx1` (Portland) sits next to them, so each database query would travel less. Changing it is one
  line in `vercel.json`.

## Things the next person should know

- Every preview shares the one dev database. Something created on a preview shows up locally too.
- Until Backend 7 fills in the Production values, production builds from `main` fail. That is
  expected. Nothing is live yet.
- Vercel runs the build on Linux, so the `if [ ... ]` in the build command works even though we
  develop on Windows. Locally, `npm run build` is the check.
- Requests over 4.5 MB are refused by Vercel, which is why Backend 2 set the upload limit to 4 MB.

## Verification

- `npm run lint`:
- `npm run build`:
- Preview link: register / log in / upload a photo / log out:
- Session cookie is `HttpOnly` and `Secure` on the preview:
- A teammate's PR gets its own preview:

## Next up

Backend 4: day-before reminders with Vercel Cron. It adds the `crons` schedule to `vercel.json`.

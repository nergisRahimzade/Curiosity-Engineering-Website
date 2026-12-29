# Handoff — Backend 1: Supabase development database

**Branch:** `backend-1-supabase-dev-db` (from `main` @ `f188d1d`, then updated to `6785785`)
**Plan task:** "Set up the Supabase development database" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress (what's left: a teammate logging in on their own computer). PR 60 is merged and PR 63 is closed, as the plan asks.

## What's done

- Supabase project `ce-club-dev`, owned by the club email, in West US (Oregon). Data API is off.
- `prisma.config.ts`: Prisma commands use `DIRECT_URL` (session pooler). If it's empty they use `DATABASE_URL`, so a local PostgreSQL still works.
- `src/lib/database-ssl.js` (new): adds Supabase's public certificate to the app's connection. Used by `src/lib/db.js` and `prisma/seed.mjs`.
- `.env.example`: explains both links.
- Both existing migrations and the sample data are in the new database. No API routes or tables changed.

## Setup

1. Ask for an invite to the Supabase organization, or for the values privately. Never put them in Git, a PR or a group chat.
2. In `.env`, set `DATABASE_URL` and `DIRECT_URL` as `.env.example` describes. The endings matter:
   - `DATABASE_URL`: port 6543, ends in `?pgbouncer=true`, **no** `sslmode`
   - `DIRECT_URL`: port 5432, ends in `?sslmode=require`
3. Run `npm ci`, `npx prisma generate`, `npm run dev`.

The database is shared and already seeded, so teammates don't run `migrate deploy` or `db seed`.
To log in with the sample accounts or run `check-roles.mjs`, you also need the `SEED_SAMPLE_PASSWORD` and `SEED_OFFICER_*` values it was seeded with.
`check-roles.mjs` needs any value in `CRON_SECRET`; without one its last row fails with 500.

## Decisions to check with the team

- **The certificate file goes beyond the plan.** With the links written as the plan has them, the app connected to Supabase **without encryption**. `?sslmode=require` fails, because Supabase signs its own certificates. The common shortcut, `sslmode=no-verify`, encrypts without checking who is on the other end, so we check against Supabase's certificate instead.
- Consider turning on "Enforce SSL" in Supabase's database settings, so unencrypted connections are refused. Not done yet.
- `AGENTS.md` still says Azure only, with Supabase and Vercel not used. Nergis should update that section.

## Things the next person should know

- **Prisma commands are encrypted but don't check the certificate.** Prisma's own engine still refused Supabase's certificate when we gave it the file with `sslrootcert`.
- The certificate expires on Apr 26, 2031. The file's top comment says where to get the new one.
- Supabase runs PostgreSQL 17; the Azure server runs 18. Restoring an Azure backup into Supabase may fail. The migrations work on both.
- Supabase pauses free projects after about a week without activity. Restore it from the dashboard.
- Photos and receipts still use Azure Blob Storage until Backend 2.
- Los Rios deletes the Azure subscription by Jan 15, 2027. Back up anything worth keeping before then.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- `npx prisma migrate deploy` and `npx prisma db seed`: ran on `ce-club-dev`
- `node scripts/check-roles.mjs` on the local dev server with Supabase: all 80 rows match the plan. This covers logging in as each role, and creating, editing and deleting an event through the transaction pooler.
- App connection: encrypted and certificate accepted; a wrong certificate is refused.
- Not checked: pages in a browser, photo and receipt uploads, a teammate's computer.

## Next up

Backend 2: move photos and receipts to a private Supabase Storage bucket, `club-files`.

# Handoff — Backend 10: README and handover

**Branch:** `backend-10-readme-handover` (from `main` @ `b8977cf`)
**Plan task:** "README and handover" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress. The documents are written. What's left needs people, see below.

**Merge Backend 8 first.** Several pages link to its `docs/setup/backups.md`.

## What's done

- `README.md`: setup from nothing, with the shared database or your own, plus checks, how changes go live, and links to every guide.
- `docs/setup/supabase.md`, `vercel.md` and `handover.md` (new). `email.md` and `file-storage.md` now point to Vercel.
- `docs/plan/architecture.md`: Vercel, Supabase, day-before reminders and the login limit instead of the Azure plan.
- `AGENTS.md`: the out-of-date parts ("no tables yet", the Azure guide).
- Removed `docs/setup/azure-database.md` and `azure-photos.md`. Git history still has them.

## What's left

1. A teammate who hasn't set up the project follows the README and reports where they get stuck.
2. Nergis or Jeji confirms the accounts table in `handover.md`, and the club picks a password manager and a private drive.
3. After production has run a few days: delete the Azure resources. The college deletes the subscription by January 15, 2027.

## Decisions to check with the team

- **`architecture.md` is now newer than its PDF.** It used to say the PDF wins. I changed that note, because the PDF still describes Azure.
- `AGENTS.md` said `main` deploys to production. Nergis's announcement says the `production` branch does, so I changed it.
- `handover.md` has no email addresses, because this repo is public.

## Things the next person should know

- Older handoffs still mention Azure. They're a record of that time, so I left them.
- Azure is still named in two code comments: `src/lib/projects.js` and `prisma/schema.prisma`.

## Verification

- `npm run lint`: passes
- `npm run build`: passes (Google Fonts replaced by a stand-in, because my build machine can't reach them)
- README, Option B, in a fresh copy with an empty local database: installing, seeding and starting all worked, five public pages opened, and `check-roles.mjs` passed for every role. One step differed: I applied the migration files with `psql`, because my machine can't download the tool behind `prisma migrate deploy`.
- Every link between these documents opens, except the ones to `backups.md` until Backend 8 is merged.
- **Not checked:** Option A, the steps on Windows, and the Vercel, Supabase and Resend menu names, which can change.

## Next up

Backend 9: test the live site as each role, once Backend 7 is done.

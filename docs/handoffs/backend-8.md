# Handoff — Backend 8: First officer and backups

**Branch:** `backend-8-backups` (from `main` @ `b8977cf`)
**Plan task:** "First officer and backups" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** The first officer exists and the first backup was restored and matched (Dec 30, 2026). Left: who backs up every week, and which private drive.

## What's done

- `docs/setup/backups.md`: creating the first officer, the weekly backup, and checking it by restoring it.
- `scripts/backup-files.mjs`: downloads every file in the `club-files` bucket. It only reads. It refuses to save inside this public repo or into a folder that isn't empty, and says so if any file fails.
- `scripts/count-rows.sql`: counts the rows in every table, to compare the live database with the restored copy.

## What's left

1. Choose who backs up every week, and write their name in `backups.md`.
2. Choose the private club drive.

## Setup

No new packages, migrations or variables. The guide uses two temporary files, `.env.first-officer` and `.env.backup`. Git already ignores both.

## Decisions to check with the team

- **Two small scripts go beyond the plan.** The plan says to download the bucket's files and compare row counts, but not how. By hand, that means opening every folder in Supabase each week.
- The plan puts production values in `.env` and removes them afterwards. The guide uses a separate file instead, so nobody can forget and run the local site on production.
- "Keep 4 weekly backups and one per term" is my suggestion.

## Things the next person should know

- `pg_dump` must be version 17 or newer, because Supabase runs 17.
- Only the `public` schema (our tables) is saved. Supabase's own tables aren't needed: login is our own code.

## Verification

- `npm run lint`: passes
- `npm run build`: passes (Google Fonts replaced by a stand-in, because my build machine cannot reach them)
- Database, on a local PostgreSQL 16: backed up, restored into an empty database, and the row counts of all 14 tables matched.
- First officer, on an empty local database, with sample data turned **on** in `.env`: created 1 officer and no sample data.
- File download, against a small fake of Supabase's storage: 232 files in nested folders all saved. A wrong key, a failing file, a used folder and a folder inside the repo each stop with a clear message.
- First real backup of `ce-club-prod`, on Windows with PostgreSQL 17 (Dec 30, 2026): restored locally, all 15 tables matched, and all 4 files were saved. It ran the guide's steps from a small PowerShell script that isn't in the repo.
- **Not checked:** typing the guide's commands one by one on Windows.

## Next up

Backend 9: test the live site as each role.

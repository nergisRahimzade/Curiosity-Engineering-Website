<!-- Backend 8: first officer, backups and restoring. -->
# First officer and backups

Supabase's free plan makes no backups, so the club makes its own **once a week**.

**Who does it:** _nobody yet. Write a name here before launch._

A backup holds names, emails, password hashes and receipts. This repo is public, so keep backups in the club's **private** drive. Never commit one or send it in a chat.

## What you need

- **PostgreSQL 17** from [postgresql.org](https://www.postgresql.org/download/), with the server and the command line tools. Supabase runs version 17, and an older `pg_dump` refuses to copy a newer database.
- On Windows, open a new Command Prompt and run this first, so it finds the tools:

```
set PATH=C:\Program Files\PostgreSQL\17\bin;%PATH%
pg_dump --version
```

- The production database password and storage key. Ask the project lead privately.

The commands below are for the Windows Command Prompt. Run them from the project folder, and change the date to today's.

## 1. Create the first officer (once, at launch)

Do this after the first production deploy, because that deploy creates the tables.

1. Make a file called `.env.first-officer` in the project folder. Git ignores it. Fill in all five lines:

```
DATABASE_URL=<production DATABASE_URL, port 6543>
SEED_OFFICER_NAME=<their name>
SEED_OFFICER_EMAIL=<their email>
SEED_OFFICER_PASSWORD=<at least 12 characters>
SEED_SAMPLE_DATA=false
```

Don't leave a line out. A missing one is read from your normal `.env`, which could put sample data on the real site.

2. Run:

```
npx prisma generate
node --env-file=.env.first-officer --disable-warning=MODULE_TYPELESS_PACKAGE_JSON prisma/seed.mjs
```

3. It should say `First officer created` and `Skipping sample data`.
4. Log in on the live site as that officer.
5. **Delete `.env.first-officer`.** This way the production values never go into your normal `.env`.

## 2. Back up the database

In Supabase, open the production project → **Connect** → **Session pooler** to find the host and user. Use port **5432**. Port 6543 doesn't work for backups.

```
mkdir C:\ce-club-backups\2027-01-15
pg_dump --dbname="host=<pooler host> port=5432 user=postgres.<project ref> dbname=postgres sslmode=require" --schema=public --no-owner --no-privileges --format=custom --file=C:\ce-club-backups\2027-01-15\database.dump
```

It asks for the database password. Nothing shows while you type.

Then save how many rows each table has, to compare later:

```
psql --dbname="host=<pooler host> port=5432 user=postgres.<project ref> dbname=postgres sslmode=require" -f scripts/count-rows.sql -o C:\ce-club-backups\2027-01-15\rows-live.txt
```

## 3. Back up the photos and receipts

1. Make a file called `.env.backup` in the project folder (Git ignores it):

```
SUPABASE_URL=<production SUPABASE_URL>
SUPABASE_SECRET_KEY=<production secret key>
```

2. Run:

```
node --env-file=.env.backup scripts/backup-files.mjs C:\ce-club-backups\2027-01-15\files
```

3. It should end with `Saved … file(s)`. If it says the backup stopped, delete the `files` folder and run it again.
4. Delete `.env.backup`.

## 4. Check that the backup works

A backup only counts once it has been restored. Do this before launch, and again about once a term. It uses a throwaway database on **your own computer**, never Supabase.

```
createdb -h localhost -U postgres ce_club_restore_test
pg_restore --dbname="host=localhost user=postgres dbname=ce_club_restore_test" --clean --if-exists --no-owner --no-privileges --exit-on-error C:\ce-club-backups\2027-01-15\database.dump
psql --dbname="host=localhost user=postgres dbname=ce_club_restore_test" -f scripts/count-rows.sql -o C:\ce-club-backups\2027-01-15\rows-restored.txt
fc C:\ce-club-backups\2027-01-15\rows-live.txt C:\ce-club-backups\2027-01-15\rows-restored.txt
```

The password here is the one you chose when you installed PostgreSQL. `fc` should say **no differences encountered**. One table can be off by a row if somebody used the site between the backup and the count.

Then delete the test copy, because it holds real people's data:

```
dropdb -h localhost -U postgres ce_club_restore_test
```

## 5. Put it away

1. Upload the dated folder to the club's private drive.
2. Delete `C:\ce-club-backups\2027-01-15` from your computer, and empty the Recycle Bin.
3. Keep the last 4 weekly backups and one per term. Delete older ones.

## If the live data is ever lost

Don't restore over the live database. Tell the project lead first. The safer way is a new, empty Supabase project: restore into it, check it, then point Vercel at it. **Nobody has practised this on Supabase yet**, only on a local database.

## Common problems

- **`server version mismatch`**: your `pg_dump` is older than 17. Check `pg_dump --version`.
- **`password authentication failed`**: the user must be `postgres.<project ref>`, not just `postgres`.
- **Can't connect at all**: the project may be paused. Supabase pauses free projects after about a week with little activity. Restore it from the dashboard.

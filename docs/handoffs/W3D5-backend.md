# Handoff — W3D5-BE Backend: Realistic seed data and role checks

**Branch:** `W3D5-BE` (from `main` @ `4f652b2`, after W3D4-BE was merged)
**Plan task:** "\* Seed realistic projects, events and activities; test every route as visitor, member, lead and officer"
**Status:** Done

## What's done

**`prisma/seed.mjs`** (sample data stays opt-in with `SEED_SAMPLE_DATA=true`; production never gets it):

- 6 projects instead of 3: added *Solar Phone Charger* (active), *Balsa Bridge Team* (completed)
  and *Drone Mapping* (archived, to show that archived projects disappear from public pages).
- 10 events instead of 4, covering every type and every month from December to March. Two are
  on purpose: *Website Sprint Review* belongs to the private website project (so the calendar shows
  it without the project's name), and *Hardware Hackathon* runs Jan 31 → Feb 1 (so a month view
  shows it in both months).
- 5 activities instead of 2.
- **Two sample accounts**, created only when `SEED_SAMPLE_PASSWORD` is set:
  `sample.lead@example.com` (a regular member who leads the weather station project) and
  `sample.member@example.com` (a member of the weather station and website projects). The
  weather station also gets a private overview. `example.com` is reserved for examples, so these
  can't be a real student's email.
- Still safe to run again: everything is found-or-created, and an existing account's password is
  never changed.

**`scripts/check-roles.mjs`**: logs in as each role and calls every API route, then prints a
table of status codes against what the plan allows. It only runs against `localhost`. Writes
send an empty body, so they stop at validation (`400` proves the role got past the permission
check without saving anything). The one real write is a temporary event that it creates, edits
and deletes.

## Setup

- New env var (name only, in `.env.example`): `SEED_SAMPLE_PASSWORD`, at least 12 characters.
- Run: `npx prisma db seed` (with `SEED_SAMPLE_DATA=true`), then `npm run dev`, then in another
  terminal `node scripts/check-roles.mjs`.

## Results: every route by role

From `node scripts/check-roles.mjs` against a local PostgreSQL with the seed's data. All 30
checks matched the plan.

| Check | Visitor | Member | Lead | Officer |
| --- | --- | --- | --- | --- |
| Register with an empty body | 400 | 400 | 400 | 400 |
| Login with a wrong password | 401 | 401 | 401 | 401 |
| `GET /api/auth/me` | 401 | 200 | 200 | 200 |
| `GET /api/me/projects` | 401 | 200 | 200 | 200 |
| List / get a public project | 200 | 200 | 200 | 200 |
| Get a private project / a missing project | 404 | 404 | 404 | 404 |
| Create a project | 401 | 403 | 403 | allowed |
| Edit the lead's own project | 401 | 403 | allowed | allowed |
| Edit a project the lead doesn't lead | 401 | 403 | 403 | allowed |
| Read / save the lead's private overview | 401 | 403 | allowed | allowed |
| List / add project members, change a project role | 401 | 403 | 403 | allowed |
| Upload a photo to the lead's project | 401 | 403 | allowed | allowed |
| A private project's photo | 401 | 403 | 403 | allowed (404: no photo yet) |
| List / get activities | 200 | 200 | 200 | 200 |
| Create / edit an activity, upload its photo | 401 | 403 | 403 | allowed |
| List events, a month of events, get one | 200 | 200 | 200 | 200 |
| Create / edit / delete an event | 401 | 403 | 403 | allowed |

"Allowed" means the request got past the permission check (a `400` for the empty body, or `200`).

Not covered here: real photo uploads to Azure Blob Storage (needs the storage account; the
check stops before storage), and logout (it only clears the cookie).

This also covers what the W3D4-BE handoff left pending: the signed-in role checks for the
events API (member and lead get `403` on writes, the officer can create, edit and delete).

## Decisions to check with the team

1. **`scripts/check-roles.mjs` is a script, not a test suite.** AGENTS.md says to add tests only
   when the team picks a test runner. It uses only Node and `dotenv`, which is already installed.
   If the team picks a runner later, these checks can move into it.
2. **Sample accounts** go beyond "seed projects, events and activities". They're needed to test
   as a lead and a member, and they're skipped unless `SEED_SAMPLE_PASSWORD` is set.

## Things the next person should know

- Every sample title ends in `(sample)`, as in W1D5. The check script finds its data by those titles.
- Re-running the seed on an older dev database adds only the new sample rows. Rows that already
  exist are left exactly as they are (the seed never updates them).

## Verification

- `npm run lint`: passes.
- `npm run build`: passes.
- Seed run twice on a fresh database: same row counts after the second run.
- `node scripts/check-roles.mjs`: 30/30 checks match.

## Next up

Week 4 starts with W4D1-BE (tasks API). Re-run `node scripts/check-roles.mjs` after each new
route and add a row for it.

# Handoff — Frontend 1: Connect and check

**Branch:** `frontend-1-connect-check` (from `main` @ `4fabae0`)
**Plan task:** "Connect the notifications page and check every page on Supabase (after Backend 1)" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

- PR 61 (connect the notifications page) and PR 60 were already merged, so there was nothing left to review there.
- `.env` points at the Supabase dev database (`ce-club-dev`), with `EMAIL_DRY_RUN=true`.
- Every page was opened as a visitor, member, lead and officer (results below). Nothing was broken.
- **Send reminder works in dry-run mode, with no mock data left.** `src/lib/sample-notifications.js` was removed in PR 61. The only change here is a comment on officer home (`src/app/officer/page.js`) that still said sending was mocked.

## Setup

Nothing new. Use the Supabase dev values from Backend 1 and `EMAIL_DRY_RUN=true`.

## Things the next person should know

- **The sample project meeting "Solar Charger Build Session" has nobody on its project.** The page correctly says "Nobody gets reminders for this event". To try a project-meeting reminder, add someone to that project first (Frontend 3 builds that form).
- **The page still describes the 30- and 5-minute reminders.** Backend 4 replaces them with one day-before reminder, and Frontend 4 changes this page to match.
- **The test logged a `manual` reminder** for "Spring Kickoff Meeting (sample)" for the 5 accounts in the dev database. Dry-run marks people as reminded, so pressing Send reminder for that event now says everyone already has it.
- Officer home still shows "Sample numbers". That's Frontend 5.
- The dev server's Turbopack cache in `.next/` grows past 600 MB. If the disk fills, `next dev` stops with "not enough space". Deleting `.next/` is safe, because it rebuilds itself.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- `node scripts/check-roles.mjs` against the local dev server on Supabase: all 80 rows match the plan.
- Every page fetched as each role (local dev server, Supabase dev database):
  - Public pages (`/`, `/projects`, `/projects/[id]`, `/activities`, `/calendar`, `/register`, `/login`, `/styleguide`): 200 for every role.
  - Member pages (`/dashboard`, `/rsvp/[formId]`, `/projects/[id]/overview`, `/projects/[id]/tasks`): visitors go to `/login`; member, lead and officer get 200.
  - All 13 `/officer` pages: visitors go to `/login`, members and leads go to `/`, officers get 200.
  - An unknown address gives 404 for every role.
  - No page showed an error screen.
- Send reminder, in headless Chrome as the officer on `/officer/notifications`:
  - First press: "Reminder sent to 5 people." The server logged "EMAIL_DRY_RUN: would send 5 email(s)".
  - Second press: "Everyone already has this reminder, so nobody new was emailed."
  - No console errors or exceptions.
- Not checked: real phones (Frontend 8) and the Vercel preview (Frontend 6).

## Next up

Frontend 2: shrink photos before upload, and change the limit text to 4 MB.

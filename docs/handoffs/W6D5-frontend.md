# Handoff: W6D5-FE Frontend: officer user guide

**Branch:** `W6D5-FE` (from `main` @ `c09be23`)
**Plan task:** "Short officer user guide; demo the site to the club officers"
**Status:** Guide done. **The demo is still to do**, once the site is live (expected around Jan 3 to 10).
Documentation only: no code, API, database or permission changes, and no new packages.

## What was added

- [`docs/officer-guide.md`](../officer-guide.md): how to do each officer job, in plain words, with a list of what isn't ready yet.
- `docs/images/officer-guide/`: five screenshots, made with sample data only.

## Found while writing it: decide before launch

1. **Officers can't publish or archive a project.** New projects start private, and neither the site nor the API can change that.
   Without a fix, no new project can appear on the public projects page unless someone edits the database.
2. **Officers can't add a member to a project.** The API exists (`POST /api/projects/[id]/members`, W3D2-BE), but no page uses it.
   Tasks and project leads only work for people already on a project. The member dashboard says "Officers add members to projects".

Neither is fixed here, because they aren't part of this task. The first needs backend work too; the second is frontend only.

## Demo outline (about 10 minutes)

Before: log in as an officer, and have a second browser logged in as a member. Only use test records.

1. **Public site (2 min):** Home, Projects, Activities, Calendar.
2. **Add an event (2 min):** create it, then show it on the public calendar.
3. **RSVP (2 min):** make a form for that event, answer it as the member, then show the answer as the officer.
4. **Run the club (3 min):** mark attendance, assign a task, log an expense and show the budget change.
5. **Members (1 min):** show how to make someone an officer, and choose Cancel.

Say up front that reminder emails aren't connected and the numbers on officer home are samples. Write down what officers ask for.
Afterwards, remove the test records. Projects, activities and events have no delete button, so agree with Nergis how to do that first.

## Things the next person should know

- When something under "Not ready yet" in the guide gets built, update that table, its date and the matching section.
- The README doesn't link to the guide yet. W6D5-BE rewrites the README, so please add the link there.

## Verification

- `npm run lint` and `npm run build`: pass.
- A script followed the guide's steps on a production build in headless Chromium, with a throwaway local database, using the
  button and field names written in the guide. All 14 checks passed.
- **Not checked:** photo and receipt uploads (they need Azure storage), a real person following the guide, and the live site.

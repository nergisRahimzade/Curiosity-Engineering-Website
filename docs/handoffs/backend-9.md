# Handoff — Backend 9: End-to-end test

**Branch:** `backend-9-project-photos` (from `main` @ `b8977cf`)
**Plan task:** "End-to-end test" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress. Visitor and officer are tested on the live site. Left: member, project lead, the morning reminder job, and removing the test records.

## Bug found and fixed

**Project photos uploaded but never showed.** `toProject()` in `src/lib/projects.js` still looked for an `https://` Azure link. Since Backend 2, photos are saved as `projects/3/<random>.jpg`, so every page got "no photo". Activity photos were not affected. Photos uploaded before this fix show up once it's live; nobody needs to upload again.

## Results on the live site (Dec 30, 2026)

| Role | Checked | Result |
| --- | --- | --- |
| Visitor | Home, calendar, sign-up and login pages open. `/officer` and `/dashboard` go to login. Members, expenses, receipts, notes and RSVP answers refuse them. A project is hidden until it's published | Pass |
| Officer | Create and publish a project, project and activity photos, two events, an edit, a meeting note, an RSVP form, a task, an expense and its receipt. All 13 officer pages open. The last officer can't be removed | Pass, except the photo bug above |
| Member | | Not done yet |
| Project lead | | Not done yet |
| Reminder job | Refuses a request without the secret | Morning run not checked. Email isn't set up, so it can't send |

The officer actions were sent straight to the API from a logged-in browser, not by filling in the forms.

## Things the next person should know

- The home page still shows made-up officers, and its social logos have no links (`src/lib/officers.js`, `src/lib/site.js`).
- There's no way to change or reset a password.
- Test records on the live site have "TEST" in their name. Projects, activities and expenses have no delete button, so they're removed in Supabase.

## Verification

- `npm run lint`: passes
- `npm run build`: passes (Google Fonts replaced by a stand-in on the build machine)
- `node scripts/check-roles.mjs` on a local production build: every role matches the plan
- With a stored photo path in a local database, the photo is on Home, `/projects` and `/projects/[id]`. Projects without a photo still show none.

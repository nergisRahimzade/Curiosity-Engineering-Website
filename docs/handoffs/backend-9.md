# Handoff — Backend 9: End-to-end test

**Branches:** `backend-9-project-photos` (merged, #85), then `backend-9-results` (docs only)
**Plan task:** "End-to-end test" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** All four roles pass on the live site and the test records are gone. Left: checking the morning reminder job, which can't send until the club has an email domain.

## Bug found and fixed

**Project photos uploaded but never showed.** `toProject()` in `src/lib/projects.js` still looked for an `https://` Azure link. Since Backend 2, photos are saved as `projects/3/<random>.jpg`, so every page got "no photo". Activity photos were not affected. Checked on the live site after release #87: photos uploaded before the fix show up, so nobody needs to upload again.

## Results on the live site (Dec 30, 2026)

| Role | Checked | Result |
| --- | --- | --- |
| Visitor | Home, calendar, sign-up and login pages open. `/officer` and `/dashboard` go to login. Members, expenses, receipts, notes and RSVP answers refuse them. A project is hidden until it's published | Pass |
| Officer | Create and publish a project, project and activity photos, two events, an edit, a meeting note, an RSVP form, a task, an expense and its receipt. All 13 officer pages open. The last officer can't be removed | Pass, except the photo bug above |
| Member | Dashboard, answer an RSVP, update their own task. Refused: members, expenses, receipts, notes, other people's answers, editing projects, creating anything, making themselves an officer (30 checks) | Pass |
| Project lead | Edit their own project, its private overview and its photo. Refused: another project, publishing, archiving, members, tasks, club money, making themselves an officer (24 checks) | Pass |
| Reminder job | Refuses a request without the secret | Morning run not checked. Email isn't set up, so it can't send |

The member, lead and officer actions were sent straight to the API from a logged-in browser, not by filling in the forms.

## Things the next person should know

- The home page still shows made-up officers, and its social logos have no links (`src/lib/officers.js`, `src/lib/site.js`).
- There's no way to change or reset a password.
- The test accounts, records and files were deleted in Supabase on Dec 30, 2026, after a backup. Projects, activities and expenses have no delete button on the site.

## Verification

- `npm run lint`: passes
- `npm run build`: passes (Google Fonts replaced by a stand-in on the build machine)
- `node scripts/check-roles.mjs` on a local production build: every role matches the plan
- With a stored photo path in a local database, the photo is on Home, `/projects` and `/projects/[id]`. Projects without a photo still show none.

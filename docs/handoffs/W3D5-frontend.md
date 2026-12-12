<!-- W3D5-FE: Officer add/edit forms and local verification handoff. -->
# Handoff — W3D5-FE Frontend: officer content forms

**Branch:** `W3D5-FE` (from `main` @ `3f50e8d`, merged PR #30)
**Plan task:** "Officer forms to add and edit projects, activities and events"
**Status:** Implemented by Codex, then reviewed and fixed by Claude Code (Dec 12). Ready for the project lead's review.

## What's done

- `/officer`: replaces the placeholder with links to the three planned content pages.
- `/officer/projects`, `/officer/activities`, `/officer/events`: saved-record list and
  add/edit form. `?edit=<id>` opens an existing record; no query opens a new form.
  Invalid/repeated/missing/archived IDs show an explicit unavailable state.
- `src/lib/officer-content.js` checks `requireOfficer()` before any content reads.
  That helper checks the current database role, so a demoted officer's old JWT
  cannot expose private project names. Visitors go to login; denied users see an
  access message; setup/database failures reach the officer retry boundary.
- Active private and public projects appear to officers, with publication labels.
  No membership or private overview data is loaded. Project creation uses the API's
  private-by-default behavior. Publication/archive controls remain unavailable.
- `ContentForm.js` and `useOfficerForm.js` use existing POST/PATCH endpoints. Since the
  review, `useOfficerForm` is a thin wrapper around W3D2's shared `useSaveForm` hook.
  Browser checks reuse the API schemas; the server remains responsible for security.
  Edits send only changed fields; clearing optional dates/location/project sends null.
  Double submissions are blocked; creation opens the saved record for further edits.
- Errors retain text and focus the first invalid field or the error message. An expired
  session offers login in a new tab. Network/server failures avoid claiming that an
  unconfirmed write definitely did not happen. No-change edits send no request.
- Project/activity photos reuse `ImageUpload`, outside the text form, after creation.
- `officer-forms.js` converts native date/time inputs from Pacific to explicit UTC
  instants with the installed Temporal polyfill. Spring's skipped hour is rejected;
  autumn's repeated hour shows an occurrence choice. Existing seconds/milliseconds
  and repeated-hour occurrence survive unrelated edits. A changed time resets its choice.
- Activity validation moved to `activity-validation.js`; event labels moved to
  `event-types.js`. Existing server exports remain compatible. Event validation now
  imports the browser-safe labels, keeping Prisma out of client forms.

## Setup

No new package, environment variable, schema, migration or API route. Existing setup
still applies (`npm ci`, generated Prisma client and configured database). Real photo
uploads still need the Azure Blob configuration documented by W3D3-BE.

## Decisions to check with the team

- Existing unresolved publication/archive policy is unchanged: newly created projects
  remain private and cannot be published through the current site/API. Nergis still
  needs to settle the backend policy before publication controls can be built.
- Events remain public even when linked to a private project, matching W3D4-BE; the
  public calendar hides the private project's title. No new policy decision here.
- Lists load the full club-sized dataset once per request, consistent with the current
  APIs. A larger club would need bounded list reads/search rather than silent truncation.
- Form navigation discards unsaved edits. Failure/retry and photo uploads preserve
  them; changing records or leaving the page does not save automatically.

## PR #30 handoff followed

Read the merged W3D4-FE handoff and PR description before implementation. This task
uses its events API/timestamp contract, the shared event labels and PR #29's uploader.
Public calendar/Home behavior stays intact. This was a handoff review, not a new
claim of Azure storage verification.

## Verification

Agent-run on Dec 12, 2026, against the final source:

- `npm run lint`: exit 0, no problems.
- `NEXT_TELEMETRY_DISABLED=1 npm run build`: exit 0. Officer routes stream request-time
  data behind Suspense; production build needs no database credentials.
- `git diff --check`: exit 0.
- **24 temporary Node assertions:** Pacific winter/summer conversion, spring gap,
  both autumn occurrences, normal-hour selector behavior, precise instant round trips,
  validation, null clearing, no-change and changed-field payloads. Initially failed
  before the helper existed; the normal-hour check also failed before its UI correction.
- **Real local integration:** production Next server, disposable PGlite PostgreSQL,
  actual repository migrations and local fixtures. Real create/edit/read operations for
  all three kinds; private project creation, field errors, one POST on double click,
  changed-field PATCHes, date clearing, event unlinking and public activity/calendar reads.
- **Roles:** visitor/member/project lead/officer page and create-API guards; a stale
  officer JWT after database demotion is denied on all four officer pages, with no private
  project title in the response. Archived projects are absent.
- **Real event editor:** Tokyo device zone still creates correct Pacific/UTC times;
  saved autumn second occurrence and milliseconds survive a title-only edit; spring gap,
  autumn choice/reset and end-after-start errors exercised through the form.
- **Failure UI:** explicitly injected 400/401/403/404/500 and dropped-network replies
  preserve text, focus the error and permit retry. These failure replies were mocked;
  successful text writes and the separate database outage were real.
- **Real read outage:** renamed the disposable activity table, observed error boundary,
  restored it and activated Try again with Enter. Empty data differs from read failure.
- **Photos:** real shared uploader with explicitly mocked Azure upload/delivery preserves
  unsaved activity text; subsequent real text save succeeds. Actual Azure upload not tested.
- **Responsive/accessibility:** event editor at 320/375/390/768/1280px and other officer
  pages at 320/390/768/1280px have no horizontal overflow. Axe WCAG A/AA/2.1 AA reports
  zero violations on officer home, all three editors, phone event editor and read error.
  Reviewed phone and fresh desktop screenshots. No unexpected browser errors.
- One scratch focus assertion initially ran before React rendered the simulated error.
  An isolated reproduction confirmed correct eventual focus; checks now wait for the
  message/focus rather than using network-idle as proof that React finished.
- Temporary checks/screenshots: `/tmp/w3d5-fe/` (not a committed test suite).
- **Not verified:** Azure database/storage, Safari/Firefox, physical phones, a real
  screen reader or large-dataset performance. Streamed forms require JavaScript.

## Claude Code review (Dec 12)

Reviewed against `tasks.md`, `architecture.md` and the W3D1/W3D2 frontend conventions.
Security, routes and API use matched the plan. Changes made:

- **One save lifecycle.** `useOfficerForm` had copied most of W3D2's `useSaveForm`
  (focus, double-submit lock, failure messages). It now calls `useSaveForm`, which gained
  optional `method`, `isNew`, `noun`, `linked` and `afterSave` settings. The two overview
  forms behave the same as before. `describeIssue`/`issuesToFieldErrors` moved to
  `lib/form-errors.js` (re-exported from `SaveForm.js`), replacing a second copy in
  `officer-forms.js`.
- **Empty event form.** Submitting it showed only the two time errors and focused Start
  time; Title, the first field, had no message. All missing fields are now listed and focus
  goes to Title.
- **Half-typed dates.** The schema's "required" message overwrote the more useful "Finish
  typing date" message. Browser-input and Pacific-time messages now win, as in W3D2.
- **Time boxes.** `step="0.001"` made Chrome show seconds and milliseconds boxes in both
  event time fields. Removed; saved times on a whole minute now load as `HH:MM`. Times
  with seconds still keep them, and unrelated edits still don't resend times.
- **Activity list dates** use `formatActivityDate` ("Nov 20, 2026"), like `/activities`.

Checked with lint, build and a disposable local PostgreSQL (migrations + seed) driven by
headless Chrome in a Tokyo time zone: empty-form errors and focus for all three kinds, one
POST on double click, no-change edits, title-only and date-clearing PATCHes, end-before-start,
spring gap, autumn occurrence (create, keep, change alone), too-long title, a database
demotion mid-edit (denied message and denied page), a missing `?edit=` id, and the W3D2
overview "Public information" save. Not re-run: axe, phone widths, photo uploads.

Not changed, worth a look later: the officer event list is oldest first, so past events
sit above upcoming ones; officer home has links but not the "stats" the plan's route table
mentions (later officer tasks add the data for them).

## Next up

W4D1-FE: officer task assignment page. Follow the same current-role-before-read pattern;
the task API is W4D1-BE. Publishing/archiving and officer members tools are separate work.

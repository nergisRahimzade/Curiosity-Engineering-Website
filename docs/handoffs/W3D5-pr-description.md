<!-- W3D5-FE: Draft PR description for the officer editors. -->
Officers can now create and edit projects, activities and calendar events from the
three routes in the plan. The pages check the current database role before loading
private data, and save through the existing APIs with field validation and retry states.

## Plan task

**ID:** `W3D5-FE` — [task plan](https://github.com/nergisRahimzade/Curiosity-Engineering-Website/blob/W3D5-FE/docs/plan/tasks.md)

> Officer forms to add and edit projects, activities and events

## What changed

- Replaced officer home placeholder with editor links; added saved-record lists,
  creation/editing and explicit loading, empty, denied, missing and retry states.
- Reused shared controls and project/activity photo uploader. Text edits send only
  changed fields; failed saves retain text and move keyboard focus to the problem.
- Added Pacific event inputs with DST gap validation and repeated-hour choice;
  preserved saved timestamps and precision during unrelated edits.
- Extracted browser-safe activity rules and event labels, retaining server exports.
- Review fixes: the officer forms now reuse W3D2's shared `useSaveForm` hook instead of
  a copy of it; empty event forms list every missing field; time boxes show minutes only.
- Wrote the handoff, implementation decisions and AI usage entry.

## Commits and why

| Commit | What | Why |
| --- | --- | --- |
| `c502183` | Officer editors, shared rules and documentation (Codex) | Complete W3D5-FE from merged PR #30 |
| `W3D5-FE: reuse shared save hook and fix officer form review issues` | `useOfficerForm` wraps `useSaveForm` (new optional `method`, `isNew`, `noun`, `linked`, `afterSave`); Zod messages moved to `lib/form-errors.js`; empty event form, date-message priority, time boxes and activity list dates fixed; docs updated (Claude Code) | Review: one save lifecycle for every form (AGENTS.md "one place for each rule") and four form bugs found in testing |

## Decisions and anything beyond the plan

- Existing publication/archive policy remains unresolved. Project creation stays
  private by default; the frontend cannot publish or archive until the backend policy
  is settled. Events retain the existing public visibility/private-title contract.
- Full lists suit the current club-sized dataset; no silent limits or persistent cache.
- A list with one URL-selected editor keeps forms usable without adding modal behavior.
- No new dependency, API, schema, migration, secret or environment variable.
- Review: `projects/SaveForm.js` (W3D2-FE) gained optional settings; its two overview
  forms keep their defaults and were re-tested.

## How it was checked

- [x] `npm run lint` passes
- [x] `NEXT_TELEMETRY_DISABLED=1 npm run build` passes
- [x] `git diff --check` passes
- [x] Agent-run production Chrome + disposable local PostgreSQL: real create/edit
  operations for all three kinds; public reads; role guards including demotion with
  stale JWT; private/archived projects; null clearing; double-submit; empty/missing/error
  states; real read outage and Enter-to-retry recovery
- [x] 24 form/date/payload assertions, plus browser DST/precision checks in a Tokyo zone
- [x] Responsive checks down to 320px and axe: zero violations on all officer pages,
  phone event editor and read error screen
- [x] Explicitly injected API/network failures verify retained text/focus/retry;
  mocked photo delivery verifies that uploads preserve unsaved form text
- [x] After review fixes (Claude Code): lint, build, and headless Chrome (Tokyo zone)
  against local PostgreSQL with migrations + seed: empty-form errors/focus for all three
  kinds, one POST on double click, no-change and changed-field PATCHes, date clearing,
  spring gap and autumn occurrence, demotion mid-edit, missing `?edit=` id, and the
  W3D2 overview save. Axe, phone widths and photos were not re-run after the fixes.
- [x] No secrets or environment values added; schema unchanged

**Limits:** Azure database/storage, other browsers, physical devices, real screen
readers and large lists were not tested. Successful text writes were real local
operations; photo success and specific failure replies were explicitly mocked.

## Handoff

- [x] [W3D5 frontend handoff](https://github.com/nergisRahimzade/Curiosity-Engineering-Website/blob/W3D5-FE/docs/handoffs/W3D5-frontend.md)

## Files owned by someone else

Backend-owned shared modules `activities.js`, `events.js` and `event-api.js` change
only to reuse browser-safe validation/labels. Existing exports and API behavior stay
the same. Backend maintainers should review these extraction changes.

## AI use

Codex read PR #30's handoff, implemented and checked the forms, ran local validation,
production-browser and accessibility checks, and wrote the documentation. Human/Azure
testing is not claimed. Claude Code then reviewed the PR against the plan and earlier FE
conventions, made the fixes in the second commit and re-tested them as listed above.
Recorded in `docs/AI_USAGE.md` and each commit's co-author trailer.

## Open questions for review

Existing question for Nergis: what is the publishing/archiving policy? This PR adds no
controls that bypass the current API restrictions.

Not changed in review, worth a look later: the officer event list is oldest first, so past
events sit above upcoming ones; officer home has links but not the plan's "stats" yet.

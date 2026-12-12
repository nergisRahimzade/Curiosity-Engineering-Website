<!-- W3D5-FE: Scoped implementation plan for the three officer editors. -->
# W3D5-FE Officer Forms Implementation Plan

**Goal:** Officer forms to add and edit projects, activities and events.
**Spec:** docs/plan/tasks.md (W3D5-FE), docs/plan/architecture.md (Officer routes).
**Architecture:** Server checks the current database role before loading officer data.
Each planned route has a record list and one add/edit form selected by `?edit=<id>`.
Writes use the existing POST/PATCH APIs. Reuse shared controls and the photo uploader.
**Tech stack:** Existing Next 16, JavaScript, React, Tailwind, Zod and Temporal polyfill.

## Constraints and assumptions

- Club-sized lists, read at request time; no persistent cache or silent truncation.
- Existing Geist, white background, dark text, blue actions; left-aligned forms,
  clear section rules and stacked phone layout. No new visual system or package.
- Authentication/authorization before private reads; no private project titles in
  static metadata, public pages or unauthorized responses.
- Existing publication/archive policy is unresolved: no controls or API changes.
- Activities/events remain public under the backend contract. Photos only after save.
- No new schema, dependencies, secrets, Azure access or committed test runner.
- Native datetime inputs mean Pacific regardless of the computer's zone. Skipped
  spring times fail; repeated fall times require an occurrence choice. Preserve
  existing seconds/milliseconds and unchanged event timestamps.
- This chat implements the plan directly; user authorized implementation on Dec 12.

## Review focus

Stale officer JWT after demotion; private project listings; DST ambiguity;
creation double clicks; changed-field edits and null clearing; API errors retaining
text; missing/archived records; 320px layout and keyboard error focus.

## Steps

- [x] Write/run temporary form/date assertions before implementation (initially fail).
- [x] Extract browser-safe activity validation and event labels, preserving API exports.
- [x] Implement `src/lib/officer-forms.js` normalization, payloads and validation;
  run temporary checks against real modules.
- [x] Add `src/lib/officer-content.js` guarded reads using existing selects/mappers.
- [x] Add shared officer page, form/hook and the three planned route pages;
  replace officer home placeholder with guarded navigation; add retry boundary.
- [x] Run lint/build and real local browser/database checks: all create/edit flows,
  roles, DST, field errors/failures, responsive layout, keyboard focus and axe.
- [x] Record findings and limits in the handoff, AI usage and prepared PR description.

## Decisions

- Keep a single editor beside the list instead of many open forms or modals;
  the URL allows direct links and an explicit missing-record state.
- Reuse the API schemas by moving only browser-safe rules out of server modules.
- Keep private project choices officer-only; offer no new publication controls.
- Use temporary Node/Playwright checks, following the repository's runner policy.

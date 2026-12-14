# AI use on this project

We use AI coding assistants openly. This file says which ones, how, and where to see what they did.

## Tools

- **Claude Code** (Anthropic): reads `CLAUDE.md`, which imports `AGENTS.md`.
- **Codex** (OpenAI): reads `AGENTS.md`.

Both follow the same rules in [`AGENTS.md`](../AGENTS.md).

## Rules

- A person reviews and understands every change before it's committed. The person who opens
  the PR is responsible for it, not the tool.
- AI never commits, pushes, merges, or touches GitHub or Azure without the person's OK.
- Commits made with an AI tool say so with a `Co-Authored-By` trailer when the tool provides one.
- Every PR has an **"AI use"** section saying which tool was used, for what, and what the person
  checked themselves.
- No secrets, passwords or member personal data are pasted into an AI tool.

## Log

| Date | Branch / PR | Tool | What it helped with |
| --- | --- | --- | --- |
| 2026-11-21 | `setup/agent-docs` | Claude Code | Wrote `AGENTS.md`/`CLAUDE.md`, the PR and handoff templates, and Markdown copies of the plan PDFs |
| 2026-11-21 | `W1D2-BE` | Claude Code | Removed Supabase/Vercel code and config, wrote the Azure database guide and `src/lib/db.js`, reviewed the Prisma setup, wrote the handoff |
| 2026-11-22 | PR #9 | Codex | Reviewed and clarified the planned Azure deployment and the branch approval and bypass guidance |
| 2026-11-22 | `W1D3-BE` | Codex | Defined the first four Prisma models, validated the schema and generated SQL offline, and wrote the backend handoff |
| 2026-11-22 | `W1D4-BE` | Claude Code | Defined the five schema part 2 models, checked them with Prisma validate/generate and an offline SQL diff, and wrote the backend handoff |
| 2026-11-22 | `setup/frontend-plan-alignment` | Claude Code | Compared the D01–D03 frontend with the new plan, moved pages to the plan's routes and route groups, fixed the accessibility gaps, turned on the jsx-a11y lint rules, wrote the handoff |
| 2026-11-23 | `W2D1-BE` | Claude Code | Wrote `src/lib/auth.js` (bcrypt + jose helpers), tested it with a throwaway script, ran lint and build, wrote the backend handoff |
| 2026-11-23 | `W2D2-BE` | Codex | Implemented registration in `f6575f6`; addressed review by rebuilding the local branch from `origin/main`, adding safe server logging and a missing-database guard, clarifying public auth routes, and updating the handoff; see the handoff for current verification results |
| 2026-11-24 | `W2D3-BE` | Claude Code | Wrote the login and logout routes, the shared session-cookie settings and login validation, checked them with curl against the Azure dev database, ran lint and build, wrote the handoff; fixed the Codex review findings |
| 2026-11-24 | `W2D3-BE` | Codex | Reviewed login/logout before commit (cross-site check, password limit) |
| 2026-11-24 | `W2D4-BE` | Claude Code | Wrote `GET /api/auth/me` and `src/proxy.js`, checked them with curl and throwaway tokens against the Azure dev database, ran lint and build, wrote the handoff; fixed the Codex review findings |
| 2026-11-24 | `W2D4-BE` | Codex | Reviewed `/me` and the proxy before commit (encoded officer paths, guard order, handoff wording) |
| 2026-11-24 | `W2D5-BE` | Claude Code | Wrote the four role helpers in `src/lib/permissions.js` and the shared `DATABASE_URL` check, checked them against the Azure dev database as visitor, member, lead, officer and demoted officer, ran lint and build, wrote the handoff; fixed the Codex review findings |
| 2026-11-24 | `W2D5-BE` | Codex | Reviewed the role helpers before commit (project id handling, log contents, officer wording) |
| 2026-11-27 | `W3D1-FE` | Claude Code | Built the projects list and detail pages, reshaped the project data layer to the public schema fields, ran lint, build and Playwright/axe checks, wrote the handoff and PR description |
| 2026-11-30 | `W3D1-BE` | Codex | Implemented projects routes, validation and Prisma public reads; publication/archive policy deferred; see backend handoff for checks |
| 2026-11-30 | `W3D1-BE` review fixes | Codex | Scoped Home Suspense, memoized detail reads with React.cache, removed sample code and lockfile noise, tightened image paths, updated handoff and prepared PR text; lint/build passed; Azure connectivity blocked live role checks |
| 2026-11-30 | `W3D2-BE` | Codex | Implemented membership/role management, private overview and dashboard APIs; multiple leads approved by Nergis; lint/build, validation and visitor checks passed; Azure checks blocked by connectivity |
| 2026-12-01 | `W3D2-FE` | Claude Code | Built `/dashboard` ("Projects I lead") and `/projects/[id]/overview` (public info + private overview forms) with server-side permission checks before private reads; ran lint, build, role/leak checks and Playwright/axe form checks against a throwaway local PostgreSQL (some failure replies mocked, labelled in the handoff); wrote the handoff and PR description |
| 2026-12-01 | `W3D3-BE` | Codex | Added activities API, bounded image upload and private Blob delivery, Azure setup guide and handoff; live Azure verification pending manual setup |
| 2026-12-06 | `W3D3-FE` | Claude Code | Built `/activities` (loading, empty, error/retry states) and the shared `ImageUpload` component, added it to the project editor and style guide; ran lint, build, a curl permission matrix and dev-browser/axe checks against a throwaway local `prisma dev` database (successful uploads mocked: Azure not configured, labelled in the handoff); wrote the handoff and PR description |
| 2026-12-07 | `W3D4-BE` | Claude Code | Wrote the events API (public list/get, officer create/edit/delete), its Zod validation and `src/lib/events.js` reads; ran lint, build, throwaway validation checks and visitor HTTP checks; wrote the handoff. Signed-in role checks pending a reachable database |
| 2026-12-03 | `W3D5-BE` | Claude Code | Extended the seed with realistic data and sample lead/member accounts, wrote scripts/check-roles.mjs and ran it, wrote the handoff |
| 2026-12-11 | `W3D4-FE` | Codex | Reviewed merged PR #29; built the public FullCalendar month grid and phone list with filters, Pacific/DST dates and retry states; replaced Home sample events; verified lint/build, 14 date assertions, real local database/browser and four-role reads, and axe checks; a second review reproduced and fixed Home event navigation and simultaneous-event numeric ordering, with five focused regression checks; documented local-only verification and Azure/browser limitations in the handoff |
| 2026-12-12 | `W3D5-FE` | Codex | Read merged PR #30's handoff; built guarded officer project/activity/event editors with shared validation, changed-field saves, photos and Pacific/DST inputs; verified lint/build, 24 form/date assertions, real local database/browser flows and role checks, injected failure/retry paths, responsive layouts and axe; mocked only photo delivery and specific failure replies; wrote handoff and prepared PR description; Azure verification remains pending |
| 2026-12-12 | `W3D5-FE` | Claude Code | Reviewed Codex's draft PR #31 against the plan and W3D1/W3D2 conventions; made the officer forms reuse W3D2's `useSaveForm`, fixed empty event-form errors and focus, error priority for half-typed dates, seconds/milliseconds time boxes and activity list dates; verified lint/build and browser flows against a disposable local PostgreSQL; updated the handoff and PR description |
| 2026-12-13 | `fix/activity-error-messages` | Claude Code | Found while testing `main`: the activities API answered with the projects API's error text. Added activity-specific 400/500 helpers; ran lint, build, visitor curl checks and a direct `readBody` check (Azure database unreachable, so no signed-in officer check); wrote the handoff |
| 2026-12-13 | `W4D1-BE` | Claude Code | Proposed the tasks API plan (Nergis chose the statuses and officer delete), wrote `src/lib/task-validation.js`, `src/lib/tasks.js` and the `/api/tasks` routes, added rows to `scripts/check-roles.mjs`; ran lint, build, the role-check script (35/35) and 46 scratch checks against a throwaway local `prisma dev` database; wrote the handoff |
| 2026-12-13 | `W4D1-FE` | Claude Code | Built `/officer/tasks` (project picker, task table, add/edit form with `useSaveForm`, delete with a confirm dialog) and the server read in `src/lib/officer-tasks.js`; ran lint, build, headless-Chrome flows as officer/demoted officer/member, axe-core and phone/desktop screenshots against a throwaway local `prisma dev` database; testing found a misleading 404 in W4D1-BE (fixed there) and a lost delete notice (fixed); wrote the handoff |
| 2026-12-13 | `W4D2-BE` | Claude Code | Asked Nergis which events take notes and attendance and whether officers may edit notes; wrote `src/lib/meeting-validation.js`, `src/lib/meetings.js`, the notes and attendance routes and `GET /api/me/tasks` (`getMyTasks`), moved `recheckOfficer` into `permissions.js`, added rows to `scripts/check-roles.mjs`; ran lint, build and a scratch Zod check. Not run against a database (Azure unreachable; Nergis tests by hand); wrote the handoff |
| 2026-12-13 | `W4D2-FE` | Claude Code | Built `/projects/[id]/tasks` (with loading, empty, denied, not-found and error states), "My tasks" and "My projects" on the dashboard, a shared `TaskTable` and a save-on-change `TaskStatusSelect`, and the server reads in `src/lib/member-tasks.js`; moved the status colours into `task-validation.js`; ran lint and build. Not tried with data (Azure unreachable; Nergis tests by hand); wrote the handoff |
| 2026-12-13 | `W4D3-BE` | Claude Code | Asked Nergis how expenses map to terms and which receipt files to allow; wrote `src/lib/expense-validation.js`, `src/lib/expenses.js`, the `/api/expenses` and `/api/budget` routes and the receipt route, split the W3D3 upload reader so receipts can include PDF, added rows to `scripts/check-roles.mjs`; ran lint, build and 27 scratch checks. Not run against a database or Blob Storage (Azure unreachable; Nergis tests by hand); wrote the handoff |
| 2026-12-13 | `W4D3-FE` | Claude Code | Built `/officer/meetings` and `/officer/meetings/[id]` (save-on-change attendance dropdowns, add/edit/delete meeting notes with a confirm dialog), the server reads in `src/lib/officer-meetings.js` and the officer home row; ran lint and build. Not tried with data (Azure unreachable; Nergis tests by hand); wrote the handoff |
| 2026-12-13 | `W4D4-BE` | Claude Code | Asked Nergis which question types RSVP forms support; wrote `src/lib/rsvp-validation.js`, `src/lib/rsvp.js` and the `/api/rsvp` routes (one form per event, questions locked once answered, delete only without answers), added rows to `scripts/check-roles.mjs`; ran lint, build and 15 scratch schema checks. Not run against a database (Azure unreachable; Nergis tests by hand); wrote the handoff |
| 2026-12-13 | `W4D4-FE` | Codex; Claude review | Built the guarded expense log, term budgets, exact-cent forms, archive/restore and receipt UI; checked a local production build in a browser with synthetic data and simulated receipt storage success; addressed Claude's receipt-prefetch and rejection-copy findings and revised the PR description; reused existing verification tools without installing packages; see frontend handoff for evidence and limitations |
| 2026-12-13 | `W4D5-BE` | Claude Code | Wrote the RSVP responses API (`PUT`/`GET` my response with the form row locked, officer responses list, `GET /api/me/rsvps` for the dashboard) and the browser-safe answer rules in `rsvp-validation.js`, added 8 rows to `scripts/check-roles.mjs`; ran lint, build, the role-check script (70/70), 11 scratch answer-rule checks and a 21-step scratch flow against a throwaway local `prisma dev` database; wrote the handoff |
| 2026-12-13 | `W4D5-FE` | Claude Code | Built `/officer/rsvp` (list, builder for new and existing forms, responses with per-option counts), the member fill page `/rsvp/[formId]` and "My RSVPs" on the dashboard, with server reads in `officer-rsvp.js`/`member-rsvp.js` and builder helpers in `rsvp-forms.js`; ran lint, build and a headless-Chrome DevTools script (34/35; the failure is an existing W4D2 dashboard landmark name) with axe-core and phone widths against a throwaway local `prisma dev` database; wrote the handoff |

<!-- W3D2-FE: Dashboard "Projects I lead" and project overview editor handoff. -->
# Handoff — W3D2-FE Frontend: Dashboard "Projects I lead"; project edit and private overview pages

**Branch:** `W3D2-FE` (from `main` @ `6b85109`, which includes W3D1-FE #22, W3D1-BE #23, W3D2-BE #24)
**Plan task:** "Dashboard "Projects I lead" section; project edit and private overview pages"
**Status:** Done. Review fixes applied (see "Review fixes"). Lint and build pass. Checked against a throwaway
local PostgreSQL with the real APIs and permission helpers. **Not checked against Azure** (no `.env`).

## What's done

- **`/dashboard`** (`src/app/(member)/dashboard/page.js`, `error.js`): new.
  - The `h1` shows at once; everything that depends on the login streams in behind `<Suspense>`
    with a skeleton and a "Loading your dashboard…" status.
  - "Projects I lead" lists only projects where the user's `project_members` row says `lead`,
    archived ones excluded. Being an officer adds nothing. Unpublished projects are included and
    marked **Not published**; public ones say **Published**. Each card has an
    "Edit project" button (screen readers hear "Edit project: <title>").
  - Non-leads see no "Projects I lead" section and no "you lead nothing" note: the plan shows
    the section only to leads (review fix).
  - Tasks, RSVPs and "My projects" are **not** built (later tasks).
  - `error.js`: "Your dashboard couldn't load" + Try again. A database failure never looks like
    "you lead nothing".
- **`/projects/[id]/overview`** (`src/app/projects/[id]/overview/`): new, outside `(public)/` as in the
  plan's folder layout, so it doesn't inherit the public page's loading and not-found screens.
  - `page.js`: static `h1` "Edit project" + "← Dashboard"; the rest streams behind Suspense.
    Results: not logged in → `/login`; not this project's lead and not an officer → "You can't edit
    this project"; bad id, missing or archived → "Project not found". Neither state shows the project's
    name. For non-officers a missing project also shows "can't edit" (the W2D5 helper checks
    membership first), so nobody can probe which ids exist.
  - Tab title and metadata are always "Edit project", `noindex, nofollow`: a private project's
    name never reaches `<title>` or history.
  - `ProjectInfoForm.js`: title, summary, status, start and end dates →
    `PATCH /api/projects/[id]` (W3D1-BE). Browser check reuses `updateProjectSchema` from
    `src/lib/project-api.js`. The end-after-start rule is left to the API (see "Review fixes").
  - `OverviewForm.js`: goals, plan, budget notes, risks → `PATCH /api/projects/[id]/overview`
    (W3D2-BE). Empty (or only spaces) is sent as `null`, the API's "clear".
  - `error.js`: "This project couldn't load" + Try again.
- **`src/lib/project-editor.js`** (new, server only, never cached): `getProjectsILead()` and
  `getProjectForEditing(id)`. Each calls `requireUser()` / `requireOfficerOrLead()` **before** any
  private read and returns `{ status: 401 | 403 | 404 }` or the data; a 500 from the helpers or a
  database error throws to `error.js`.
- **`src/components/projects/SaveForm.js`** (new, client): `useSaveForm`, `FormProblem`, `SaveBar`,
  shared by both forms.
- **`src/components/projects/ProjectGrid.js`:** new `PublishedBadge` next to `ProjectStatus`,
  used by the dashboard and the editor (review fix: it was written twice).
- **`src/lib/projects.js`:** `toProject()` is now exported (comment added) so the dashboard formats
  dates and status like the public pages. No other change.

### How the forms behave

- Both `<form>`s have `method="post"`. If Save is pressed before the page's JavaScript loads, the
  browser submits the form itself; the default GET would put goals, plan, budget notes and risks in
  the URL (history, server logs). A POST keeps them in the body; the server just returns the edit
  page and saves nothing. Once JavaScript runs, the form sends its PATCH instead.

- Only **changed** fields are sent, so a save never overwrites someone else's edit to a field you
  didn't touch. Nothing changed → "No changes to save." and no request.
- One request at a time (`sendingRef`): extra clicks or Enter while saving do nothing. Fields are
  `readOnly` (not disabled, which would drop focus) and the status line says "Saving…".
- Success: "Public information saved." / "Private overview saved." in a `role="status"` line, focus
  stays put, the fields show what the API stored (trimmed), then `router.refresh()` re-reads the page.
- Validation errors appear under their field (`aria-invalid` + `aria-describedby`), focus goes to
  the first one. API `400` issues are mapped to fields the same way, with plain wording
  ("Title is required.", "Plan can be at most 10,000 characters.").
- Failures keep every typed value and move focus to the message above the form:
  network/500 ("nothing was saved… try again"), `403` (permission removed), `404` (archived/gone),
  `401` (login expired, with a **Log in again** link that opens in a new tab so the unsaved text
  survives; then come back and press Save).
- **No `maxLength` attributes:** they silently cut pasted text. Limits are checked on Save with a
  message, and near 10,000 characters the overview hint shows a running count.
- **Half-typed dates:** a date box with "03/__/2026" reads as `""` in browsers, which would clear the
  saved date. The form checks `validity.badInput` and asks you to finish or clear it.

## Review fixes (after the first review, 2026-12-01)

Reviewed by Coby with help from Claude Code and Codex.

- **Private overview could end up in the URL** → `method="post"` on both forms (above).
- **Stale dates could block a valid save:** the browser compared the dates from page load, so if
  another lead moved the end date meanwhile, changing only the start date was refused in the
  browser though the API would accept it. The browser `projectDatesSchema` check is gone; the API
  compares against the saved dates and its 400 shows on End date.
- **Non-leads saw "You don't lead any projects…"** → removed, per the plan.
- **Published badge written twice** → shared `PublishedBadge` in `ProjectGrid.js`.

## Setup

No new packages, env vars or migrations.

## Decisions to check with the team

- **Server reads repeat two API queries (agreed with Coby).** `project-editor.js` runs the same
  Prisma queries as `GET /api/me/projects` and `GET /api/projects/[id]/overview` (same selects, same
  `archived: false`), instead of the page calling its own API over HTTP or refactoring the route
  handlers. The file header names both endpoints. **Nergis:** if either query changes, change it
  there too, or we can move each into one shared function both the route and the page call (as
  W3D1 did with `getPublicProject`).
- **Overview validation in the browser repeats one rule.** `overviewSchema` is in
  `src/lib/project-management.js`, which imports Prisma, so a client file can't import it.
  `OverviewForm.js` repeats its rule (trim, then at most 10,000 characters, as
  `OVERVIEW_MAX_LENGTH`); the API's `400` reply is still mapped to fields if they ever differ.
  Moving `overviewSchema` (and `text`) into a Prisma-free file like `project-api.js` would let the
  form import it. That's a backend file, so not done here.
- **The dashboard shows "Published / Not published"**, so its query also selects `isPublic`
  (`GET /api/me/projects` doesn't). Only leads see it, for their own projects.
- **Publishing and archiving can't be changed** (the API rejects `isPublic` / `archived` until
  that policy is decided). The editor shows the state and says it can't be changed yet.
- **No photo field.** Uploads are W3D3; the PATCH leaves `imageUrl` alone because it's never sent.
- **`src/proxy.js`** (backend-owned) still sends members who open `/officer` to `/` with the
  comment "/dashboard isn't built yet". Now it is; Nergis may want `/dashboard` there. Not changed.
- **Login doesn't return you to the page you came from** (no `?next=`). After the proxy or a page
  sends you to `/login`, you go to the dashboard. A later task could add it.

## Things the next person should know

- **Private reads must stay uncached.** Don't add `"use cache"` to `project-editor.js`: it would
  share one user's projects or overview with everyone. Public pages are request-time since W3D1-BE,
  so saves need no `revalidateTag`; `router.refresh()` is enough.
- **Never use `getPublicProject()` for editing:** it hides unpublished projects, which a lead
  must still be able to edit.
- With `cacheComponents`, anything that reads the cookie must sit inside `<Suspense>`. Both pages
  are partial prerenders: the static shell holds no user data.
- Chrome adds a space around `sr-only` text inside our flex-box `Button` ("Edit project : Title").
  Use `aria-label` that starts with the visible words instead, as on the dashboard cards.
- W4D2-FE adds "My tasks" to `/dashboard`: put it inside `DashboardContent` (same Suspense) and reuse
  `getProjectsILead()`'s pattern for a `getMyTasks()`.

## Verification

Run on 2026-12-01.

- **`npm run lint`:** 0 problems (Mac checkout, through the linked shell; changed files re-linted in
  the sandbox after the last fix).
- **`npm run build`:** passes on a clean copy (`npm ci`) in the cloud sandbox. As in W2D3–W3D1,
  Geist was mocked **for that build only** (`NEXT_FONT_GOOGLE_MOCKED_RESPONSES`, Google Fonts is
  blocked there) and `prisma generate` ran with `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1`. No repo
  file changed for this. `/dashboard` and `/projects/[id]/overview` are partial prerender (◐).
  **Please run `npm run build` once on a Mac before merging.**
- **Integration setup (real code, throwaway database):** `next start` with the real API routes,
  permission helpers, login and JWT cookies, against a **local PostgreSQL 16 in the sandbox**
  created from `prisma/migrations/20261122091540_init/migration.sql`. Five test users (member, lead,
  unrelated lead, officer, officer who leads) and four projects (public, unpublished, someone else's,
  archived) with marker words in every private field. Nothing touched Azure; the database was
  deleted afterwards.
- **Access (curl, every page × every role, plus marker search in the full HTML):**
  - visitor → `307 /login` on `/dashboard` and all overview URLs; API `401`.
  - member → dashboard with no lead section; every overview → "can't edit"; API GET/PATCH `403`,
    database unchanged.
  - unrelated lead → only their own project listed; the other lead's projects → "can't edit".
  - correct lead → their public **and unpublished** project listed and editable; a project they're
    only a member of isn't listed; their archived project → "not found".
  - officer who leads nothing → no lead section, but can open and save any project's overview.
  - officer who leads → only the project they lead is listed.
  - **No private marker or unpublished title appeared in any unauthorized response**, including
    metadata. Public `/`, `/projects`, `/projects/2` (unpublished) and `/projects/4` (archived) show
    none either.
  - A valid token for a **deleted user** passes the proxy, and the pages themselves redirect to
    `/login`. A **member holding an officer-role token** gets "can't edit" (role read from DB).
- **Browser (Playwright + Chrome, axe-core WCAG 2.0/2.1 A+AA + best practice): 75/75** after the
  review fixes (68/68 before them), plus the
  database-down run below. Lines marked [MOCKED] replace the API reply in the browser; everything
  else hit the real API and database.
  - Real login form → navbar shows Dashboard → dashboard → "Edit project: …" → editor.
  - Real saves persisted and were read back from the database: status trimmed (`"  paused  "` →
    `paused`), overview goals trimmed, plan and risks cleared to `NULL`; officer saving a project
    they don't lead; the public `/projects/1` page showed a lead's status change immediately.
  - No changes → no request. Validation: empty title (focus on Title, no request); half-typed
    date; 10,001-character paste kept whole, error shown, no request.
  - **Real API 400:** end before start → message on End date, focus there, database unchanged.
  - **Stale dates:** end date moved in the database after the page loaded; changing only the start
    date to a day after the page's old end date saved (real), and the newer end date was kept.
  - **Before JavaScript loads** (app bundles blocked): both forms are `method="post"`; Save sends a
    POST to the page URL with no query string, the private text never appears in the URL, the
    server answers 200 with the edit page and saves nothing, and its log doesn't print the body.
  - Duplicate submission: 3 clicks + Enter during a slowed request → **1** PATCH.
  - [MOCKED] network failure → message focused, values kept → Save again succeeded (real).
  - [MOCKED] 500 / 403 / 404 / 401 replies → right message, values kept; 401 offers Log in again.
  - [MOCKED] 400 with a `plan` issue → message under Plan, focus there.
  - **Real 403:** lead demoted in the database while the page was open → save refused, text kept,
    database unchanged; reload shows "can't edit" with no private text.
  - **Real 401:** cookie cleared while the page was open → session message, text kept.
  - Keyboard: Tab from the last field reaches Save; Enter saves.
  - 1280px and 390px: no sideways scroll; **axe 0 violations** on the dashboard (lead, officer/empty),
    editor (both widths), denied page (member, unrelated lead), home and `/projects`.
  - Heading order h1 → h2 → h3 on the dashboard; h1 → h2 on the editor.
  - Regression: home Featured links and `/projects` list only public projects (1, 3); public detail
    page; logout from the navbar → visitor links, then `/dashboard` → `/login`. No page errors.
  - **Database down:** both pages show their "couldn't load" state (`role="alert"`, own tab title),
    never empty or denied; Try again recovers once the database is back. The static shell carries
    the loading status.
- **Not verified:** Azure (no credentials here), Safari/Firefox, a real screen reader, a real phone,
  two people editing the same project at once (the API locks the row; not exercised from the UI).

## Next up

W3D3-FE: Activities page with photos; shared image upload component. The photo field for
projects can join `ProjectInfoForm` once uploads exist.

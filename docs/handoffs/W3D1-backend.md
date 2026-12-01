<!-- W3D1-BE: Projects API implementation and outstanding verification. -->
# Handoff — W3D1-BE Backend: projects API

**Branch:** `W3D1-BE`, starting at `31917e2` (matches locally recorded origin/main; no fetch).
**Plan task:** "Projects API: list and get (public), create (officer), update (officer or project lead)"
**Status:** Implemented locally; policy decisions and full verification pending. Not committed or pushed.

## What's done

- `GET /api/projects`: public, `200 { projects }`; only public, nonarchived records.
- `GET /api/projects/[id]`: public, `200 { project }`; missing/private/archived returns identical `404`.
- `POST /api/projects`: `requireOfficer`, `201 { project }`. Required title, summary, status; optional imageUrl, startDate, endDate. New rows use database defaults: private and not archived.
- `PATCH /api/projects/[id]`: `requireOfficerOrLead`, `200 { project }`. Partial update of the same fields. Row lock within a transaction makes combined date validation consistent across competing edits.
- `src/lib/project-api.js`: strict Zod schemas, JSON parsing, date conversion and safe errors. Unsupported fields and empty patches rejected. Dates use YYYY-MM-DD; nullable optional values can be cleared with null. Image paths must be site-relative until Blob Storage work.
- IDs use the shared positive PostgreSQL Int parser. Bad IDs/input/JSON return 400; unauthenticated writes 401; insufficient permissions 403; missing rows 404; unexpected failures generic 500. Existing helper returns 403 for a nonofficer without membership even if the requested project does not exist.
- Public reads share `src/lib/projects.js` with pages. They now use Prisma and preserve the frontend shape (string IDs, date-only strings and display labels). Write responses use selected Prisma fields (numeric IDs and serialized dates). They contain no membership or overview records.
- Public reads are request-time and uncached, with no-store on successful GET responses. No tag invalidation is necessary. Sample project module remains unused; notices are disabled. Events remain sample data.

## Setup

No new packages, migrations or environment names. Existing DATABASE_URL and JWT_SECRET are needed at runtime. Generated Prisma client must exist as in the existing setup.

## Decisions to check with the team

- User explicitly deferred publication/archive policy. Both `isPublic` and `archived` are rejected in write bodies until that decision. Archived records cannot be edited (404). Consequently newly created projects remain private; publishing is not yet available through these endpoints.
- Status remains free text. Proposed limits: title 200, summary 10000, status 100, image path 2048 characters.
- Request-time uncached reads replace the frontend cache to avoid build-time Azure dependencies and stale visibility. This adds database reads per request.
- Frontend-owned files touched: public loading boundary, Home, ProjectGrid, and detail-page comment. Home/grid rethrow Next runtime signals and log only safe error codes/names.
- Existing package-lock.json change predates this work and was left alone.

## Verification

- `npm.cmd run lint`: passed. npm.ps1 is blocked by local PowerShell execution policy, so the Windows cmd wrapper was used.
- `npm.cmd run build`: failed fetching Geist from Google Fonts; production compilation/prerender verification remains incomplete. Telemetry disabled for this run.
- Local Node assertions passed: trimming, rejecting publication/archive/membership fields, empty PATCH rejection, invalid calendar date rejection, reversed date range rejection, UTC date conversion.
- `git diff --check`: passed.
- Not run: Azure-backed API checks, concurrent updates, browser checks, or full visitor/member/lead/officer matrix. No database records were created by this task.

## Next up

Resolve pending policies, finish build and live role checks, then prepare the PR with this handoff and AI disclosure. W3D2 adds membership/lead management and private overviews.

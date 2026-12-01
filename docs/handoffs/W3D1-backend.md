<!-- W3D1-BE: Projects API implementation and outstanding verification. -->
# Handoff — W3D1-BE Backend: projects API

**Branch:** `W3D1-BE`, starting at `31917e2` (matches locally recorded origin/main; no fetch).
**Plan task:** "Projects API: list and get (public), create (officer), update (officer or project lead)"
**Status:** Initial implementation committed as `3afa6c9` and reviewed in the W3D1-BE PR. Review fixes are local and uncommitted. Lint/build pass; Azure role checks and policy decisions remain pending.

## What's done

- `GET /api/projects`: public, `200 { projects }`; only public, nonarchived records.
- `GET /api/projects/[id]`: public, `200 { project }`; missing/private/archived returns identical `404`.
- `POST /api/projects`: `requireOfficer`, `201 { project }`. Required title, summary, status; optional imageUrl, startDate, endDate. New rows use database defaults: private and not archived.
- `PATCH /api/projects/[id]`: `requireOfficerOrLead`, `200 { project }`. Partial update of the same fields. Row lock within a transaction makes combined date validation consistent across competing edits.
- `src/lib/project-api.js`: strict Zod schemas, JSON parsing, date conversion and safe errors. Unsupported fields and empty patches rejected. Dates use YYYY-MM-DD; nullable optional values can be cleared with null. Image paths must be site-relative until Blob Storage work.
- IDs use the shared positive PostgreSQL Int parser. Bad IDs/input/JSON return 400; unauthenticated writes 401; insufficient permissions 403; missing rows 404; unexpected failures generic 500. Existing helper returns 403 for a nonofficer without membership even if the requested project does not exist.
- Public reads share `src/lib/projects.js` with pages. They now use Prisma and preserve the frontend shape (string IDs, date-only strings and display labels). Write responses use selected Prisma fields (numeric IDs and serialized dates). They contain no membership or overview records.
- Public reads are request-time and uncached, with no-store on successful GET responses. No tag invalidation is necessary. Unused sample project module, sample notices and constant flag removed. Events remain sample data.

## Setup

No new packages, migrations or environment names. Existing DATABASE_URL and JWT_SECRET are needed at runtime. Generated Prisma client must exist as in the existing setup.

## Decisions to check with the team

- User explicitly deferred publication/archive policy. Both `isPublic` and `archived` are rejected in write bodies until that decision. Archived records cannot be edited (404). Consequently newly created projects remain private; publishing is not yet available through these endpoints.
- Status remains free text. Proposed limits: title 200, summary 10000, status 100, image path 2048 characters.
- Request-time uncached reads replace the frontend cache to avoid build-time Azure dependencies and stale visibility. This adds database reads per request.
- Frontend owner: Coby (confirmed by Nergis). Home, ProjectGrid and project detail page changed; public loading boundary removed. Coby review/agreement remains pending.
- Removed unrelated peer metadata changes from package-lock.json; it matches the PR base (`31917e2`).

## Verification

- `npm.cmd run lint`: passed. npm.ps1 is blocked by local PowerShell execution policy, so the Windows cmd wrapper was used.
- `npm.cmd run build`: passes on the review fixes with network access for Geist, telemetry disabled. A restricted run failed only on font download. The supplied review also reports lint/build passed on `3afa6c9` in a clean checkout without .env.
- Local Node assertions passed: trimming, rejecting publication/archive/membership fields, empty PATCH rejection, invalid calendar date rejection, reversed date range rejection, UTC date conversion.
- `git diff --check`: passed.
- Running production server: visitor POST/PATCH returned 401; malformed IDs returned 400. Home streamed the hero, events and Featured projects fallback before the database completed.
- Image assertions passed for valid site paths/null and rejected backslashes, protocol-relative URLs, remote URLs and control characters.
- Azure connectivity probe (SELECT 1) could not connect within the configured 8-second timeout. Full member/lead/officer, concurrent-update and browser checks remain pending. No database fixtures were created.

## Next up

Resolve pending policies, complete live role checks, and obtain Coby review before merge. W3D2 adds membership/lead management and private overviews.

## Frontend impact and review fixes

- Coby owns the affected frontend files. Home's hero and events render without waiting for the database; only Featured projects is inside Suspense. The broad `(public)/loading.js` workaround was removed.
- `React.cache` deduplicates `getPublicProject(id)` between metadata and page rendering in one request. It does not introduce persistent caching; that policy remains Nergis's decision.
- Project sample notices are gone; Home still labels its sample events.
- Shared image-path validation rejects backslashes, protocol-relative paths and whitespace/control characters on writes and public reads.
- Fixed the AI-use table. Corrected PR text is prepared in `W3D1-pr-description.md`; GitHub CLI is unauthenticated, so it has not been applied remotely.

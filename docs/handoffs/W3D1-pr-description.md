<!-- W3D1-BE: Prepared PR description; apply after committing the local review fixes. -->
## Plan task

**ID:** W3D1-BE

Projects API: list and get (public), create (officer), update (officer or project lead).

## What changed

- Added public project list/detail endpoints, officer creation, and officer/project-lead updates with strict validation.
- Connected public pages to Prisma, excluding private and archived projects.
- Scoped Home's database wait to Featured projects using Suspense, preserving the hero and events in the initial page shell.
- Used React.cache to share detail reads between metadata and page rendering within one request.
- Removed sample project code and unrelated lockfile metadata; rejected unsafe image paths on writes and reads.

## Commits and why

| Commit | What | Why |
| --- | --- | --- |
| `3afa6c9` | Projects API and Prisma integration | Connect project pages to real data and enforce editing permissions |

Review fixes are currently local and uncommitted; add their actual commit hash before publishing this description.

## Decisions and anything beyond the plan

- Cross-request caching remains disabled pending Nergis's decision. React.cache only deduplicates reads in one render.
- Publication/archive policy remains pending: write bodies reject isPublic and archived; new projects remain private; archived projects cannot be edited.
- Status remains free text; image paths are site-relative until Blob Storage integration.
- No new packages, migrations or environment variables.

## How it was checked

- [x] Lint passes on the review fixes.
- [x] Production build passes with network access for the Geist download. The reviewer also verified `3afa6c9` without .env.
- [x] Local validation checks cover invalid dates, date ordering, unknown fields, empty updates, UTC conversion and unsafe image paths.
- [x] Running production server: visitor POST/PATCH return 401; malformed IDs return 400.
- [x] Home streams hero, events and featured loading fallback before its database request completes.
- [x] Lockfile matches PR base; diff whitespace check passes.
- [ ] Azure-backed role matrix and concurrent updates: connection probe timed out before creating fixtures.
- [ ] Browser checks and Coby's frontend review.
- [x] No new environment variables or schema migrations.

## Handoff

[W3D1 backend handoff](W3D1-backend.md)

## Files owned by someone else

**Owner: Coby**, confirmed by Nergis. Changes affect Home, ProjectGrid, the project detail page, and removal of the broad public loading boundary. Owner agreement/review is pending.

**Frontend impact:** Home's hero and events no longer wait for project data. Only Featured projects displays its loading fallback. Project sample notices are removed; sample events remain labelled. The project response shape used by the pages is unchanged.

## AI use

Codex implemented and checked the changes. Claude Code (Opus 5.5) authored the supplied review. AI use is recorded in docs/AI_USAGE.md.

## Open questions for review

- Keep request-time public database reads for now, or restore persistent caching with invalidation?
- Who may publish, archive, restore, or edit archived projects?
- Are the proposed field-length limits acceptable?
- Complete the Azure role matrix and obtain Coby review before merging.

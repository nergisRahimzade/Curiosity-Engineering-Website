# Handoff: fix/project-api-responses (Backend): every project reply goes through toProject()

**Branch:** `fix/project-api-responses` (from `main` @ `595db2a`)
**Plan task:** none. This is a bug fix to W3D1-BE / W3D2-BE (projects API), found while testing `main` on Dec 13, 2026.
**Status:** Done

## What's done

`GET /api/projects` and `GET /api/projects/[id]` format projects with `toProject()`
(`src/lib/projects.js`). Four other routes sent the raw database row instead:

| Route | Reply |
| --- | --- |
| `POST /api/projects` (officer) | `201 { project }` |
| `PATCH /api/projects/[id]` (officer or lead) | `200 { project }` |
| `GET /api/projects/[id]/overview` (officer or lead) | `200 { project, overview }`, `project` keeps `isPublic` |
| `GET /api/me/projects` (signed in) | `200 { projects }`, each keeps `projectRole` |

What the raw row got wrong:

- **`imageUrl` was the private Azure Blob address** (`https://….blob.core.windows.net/…`).
  W3D3-BE serves photos only through `/api/projects/[id]/image`, which checks who may see them.
  A browser can't load the raw address (the container is private), and it shouldn't leave the server.
  Now it's `/api/projects/[id]/image`, like on the public pages.
- **Dates had a time on them** (`"2027-01-05T00:00:00.000Z"`). Now they're `"2027-01-05"`, like GET.
- **Two shapes for one thing.** AGENTS.md: "keep one place for each mapping (like `toProject()`)".

## Reply shape changes (check before relying on the old shape)

- `id` is now a **string** (`"7"`), the same as `GET /api/projects`.
- Added: `statusLabel`, `dateLabel`. Changed: `imageUrl`, `startDate`, `endDate` (as above).
- The two forms that read these replies (`ProjectInfoForm` and the officer project form) only
  use `id`, `title`, `summary`, `status` and the first 10 characters of the dates, so they work
  with both shapes (checked; see Verification).

## Setup

None.

## Things the next person should know

- New project routes should reply with `toProject(row)` (plus any private extra like `isPublic`
  or `projectRole`), never the raw row.
- `src/app/projects/[id]/overview/ProjectInfoForm.js` (frontend): only its date comment changed.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- Fed a realistic row (blob `imageUrl`, `Date` start date) through the new code path and then
  through `ProjectInfoForm`'s and the officer form's save readers: both read the same values as
  before; `imageUrl` came out as `/api/projects/7/image`.
- Not checked as a signed-in officer/lead/member: the Azure dev database was unreachable (P1001)
  during testing. Please try one project save and the dashboard once it's reachable.

<!-- W3D2-BE: Project membership and private overview API handoff. -->
# Handoff ? W3D2-BE Backend: members and overviews

**Branch:** W3D2-BE, from merged W3D1 at `0bf2f51`.
**Plan task:** "Project members API (officer adds members, sets lead); project overview API (lead or officer)"
**Status:** Implemented locally; lint/build and visitor checks pass. Azure-backed role/concurrency checks remain pending. Not committed or pushed.

## What's done

| Route | Permission | Contract |
| --- | --- | --- |
| GET /api/projects/[id]/members | Officer | 200 { members }; rows have projectId, userId, projectRole and user { id, name } |
| POST /api/projects/[id]/members | Officer | { userId } -> 201 { member }; new membership always starts as member |
| PATCH /api/projects/[id]/members/[userId] | Officer | { projectRole: member or lead } -> 200 { member } |
| GET /api/projects/[id]/overview | Officer or this project's lead | 200 { project, overview }; overview is null until first save |
| PATCH /api/projects/[id]/overview | Officer or this project's lead | Partial { goals, plan, budgetNotes, risks } -> 200 { overview }; first save creates the row |
| GET /api/me/projects | Signed-in user | 200 { projects }; selected project fields plus projectRole, limited to their own memberships |

- Reuses W2D5 permission checks and W3D1 public field selection, body parsing and safe errors.
- Multiple leads allowed, explicitly approved by Nergis in this session. Promotion does not demote other leads. Officers can demote a lead to member; no rule requiring at least one lead was added.
- Private projects are available through protected overview/dashboard reads. Ordinary project members cannot read overviews or the membership roster.
- Strict Zod validation: integer IDs 1?2147483647, text fields at most 10000 characters, null clears a field, omitted fields remain unchanged, empty updates and unknown fields rejected.
- Project-row locks serialize new membership, role and overview writes. Overview writes recheck lead membership inside the lock to handle concurrent role changes.
- Compound membership key catches duplicates (409). Missing authorized resources return 404; invalid inputs 400; missing session 401; wrong role 403; unexpected errors generic 500. Existing lead helper can return 403 before revealing whether a project exists.
- Protected successful responses use Cache-Control: no-store. No password hashes, overview data or other users' memberships are included in dashboard output.

## Setup

No new packages, schema migrations, or environment variables. Existing DATABASE_URL, JWT_SECRET and generated Prisma client required at runtime.

## Decisions to check with the team

- Archived projects are excluded from these endpoints, consistent with W3D1's temporary restriction. Archive read/edit policy is still pending; this is not a settled permanent policy.
- GET /api/me/projects is a supporting addition for the plan's dashboard, not an explicitly named backend endpoint.
- Text limits and API response shapes are implementation choices. Project dates serialize as ISO timestamps and IDs as numbers in protected responses; public page formatting remains in projects.js.
- Membership removal, officer account promotion, publication and archive/restore operations are not included.

## Frontend impact

Coby owns frontend pages. No frontend files changed. Dashboard can filter projectRole === "lead". The overview GET provides editable project information even for private projects; save those public fields through W3D1 PATCH /api/projects/[id], and private fields through PATCH /overview. Names in the officer roster come from user.name. Adding a member requires an existing numeric user ID; a user directory/search is not added here.

## Verification

- npm.cmd run lint: passed.
- npm.cmd run build: passed with network access for Geist; telemetry disabled.
- Node assertions: valid/invalid membership IDs, unknown fields, role enum, nullable/trimmed overview fields, empty update rejection and length limits passed.
- Production HTTP checks: all six endpoints return JSON 401 to visitors with valid resource IDs.
- Azure SELECT 1 probe failed to connect within the configured 8-second timeout. No database fixtures created. Member/lead/officer authorization, duplicate writes, upsert persistence and concurrency remain unverified against Azure.
- No new test runner installed.

## Next up

Complete Azure role checks before merge. W3D3-BE adds activities and Blob Storage uploads. Resolve archive policy separately.

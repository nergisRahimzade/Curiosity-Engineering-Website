# Handoff: W4D1-BE Backend: tasks API

**Branch:** `W4D1-BE` (from `main` @ `1d2b2dd`)
**Plan task:** "Tasks API: officers create and assign; project members view tasks and update their own status"
**Status:** Done. Checked against a throwaway local database; not yet against Azure (unreachable on Dec 13).

## What's done

Routes live in `src/app/api/tasks/`, the folder the architecture doc names.

| Route | Who may call it | Request | Reply |
| --- | --- | --- | --- |
| `GET /api/tasks?projectId=7` | Officers, and anyone on project 7 (member or lead) | | `200 { tasks }`, soonest due date first, no due date last |
| `POST /api/tasks` | Officers | `{ projectId, title, description?, status?, dueDate?, assigneeId? }` | `201 { task }` |
| `PATCH /api/tasks/[id]` | Officers: any field. The task's assignee: only `{ status }` | Only the fields that change | `200 { task }` |
| `DELETE /api/tasks/[id]` | Officers | | `204` |

Each task in a reply (`toTask()` in `src/lib/tasks.js`):
`{ id, projectId, title, description, status, statusLabel, dueDate: "2027-01-15" | null, assignee: { id, name } | null, createdBy: { id, name } }`.

**Errors:** `400 { error: "Invalid task details.", errors }` (Zod), `401` not logged in,
`403` wrong role, `404` task or project not found, `500` "Unable to load or save tasks…".

**The rules, and where they're checked:**

- **Status** must be `todo`, `in_progress` or `done` (Nergis, Dec 13). New tasks start as `todo`.
  The column is still text, so the list lives only in `src/lib/task-validation.js`.
- **The assignee must be on the task's project** (`checkAssignee`). The database doesn't check this
  (W1D4 handoff). `assigneeId: null` unassigns.
- **The creator** is always the officer making the request. A `createdById` in the body is rejected
  (the schemas are `.strict()`). `projectId` can't be changed after creation.
- **Sensitive action** (architecture, "Authorization"): every write locks the rows and re-reads
  the user's role in the same transaction, so a demoted officer can't create, assign or delete.
- **Non-officers:** the assignee may change the status only while they're still on the project.
  A non-officer sending anything but `{ status }` gets `403` before the task is even looked up, so
  that answer is the same whether the task exists. A `{ status }` from someone outside the project
  gets `404` (and a project's list gets `403` whether it exists or not), so ids can't be probed.
- **Archived projects** are treated as gone, as in W3D1: no list, no new tasks, no edits (`404`).
- **Delete** (officers only) was approved by Nergis on Dec 13. Nothing else points at a task, so
  deleting one can't break other records.

**Files:**
- `src/lib/task-validation.js`: statuses, labels and Zod schemas. Browser-safe, for the W4D1-FE form.
- `src/lib/tasks.js`: `toTask`, replies, `projectRoleOf`, `checkAssignee`, `recheckOfficer`, `lockTask`.
- `src/app/api/tasks/route.js` (GET, POST) and `src/app/api/tasks/[id]/route.js` (PATCH, DELETE).
- `scripts/check-roles.mjs`: five task rows added.

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

- Status values and officer delete: decided by Nergis (Dec 13, 2026).
- **Project leads have no extra task rights.** The plan says "only officers assign", so a lead is
  treated like any other project member here.
- There's no `GET /api/tasks/[id]` for a single task: nothing needs it yet. "My tasks" for the
  dashboard (W4D2-FE) will need a list across projects, e.g. `GET /api/tasks?mine=1`.

## Things the next person should know

- **Lock order:** writes to one task lock the task row first, then its project (`lockTask`).
  `POST` locks only the project (`withProject`). Keep this order in new task code.
- If a member is removed from a project, tasks assigned to them stay assigned until an officer
  reassigns them. The removed member can't change them (`404`).

## Verification

- **Review fix (W4D1-FE testing):** a just-demoted officer saving the task form saw "This task
  no longer exists". An officer-only edit from a non-officer now gets `403` before the task lookup.

- `npm run lint`: passes. `npm run build`: passes.
- **Setup:** production build (`next start`, port 3100) against a throwaway local database
  (`npx prisma dev --name w4d1-test`), migrated with `prisma migrate deploy` and filled with
  `prisma db seed` (sample data on, throwaway passwords and `JWT_SECRET`). No Azure contacted.
- `node scripts/check-roles.mjs`: **all 35 rows match the plan**, the 5 new task rows included.
- A scratch script (not committed) made **48 checks**, all passing, among them:
  - **Lists:** visitor 401, member/lead/officer 200; a member not on the project 403, including for a missing project id; archived or missing project for an officer 404.
  - **Creating:** member and lead 403; unknown status, Feb 30 due date or a `createdById` in the body 400; an assignee not on the project 400; archived project 404; the title is trimmed and an empty description becomes null.
  - **Editing:** the assignee may set the status (200) but not the title or assignee (403); the lead, who isn't the assignee, 403; a member on another project's task: status 404, title 403; after reassignment the old assignee 403 and the new one 200; an assignee removed from the project 404; a task on a now-archived project 404.
  - **Demoted officer** (token still says officer): create 403, reassign 403 (also for a missing task), delete 403.
  - **Deleting:** member and lead 403; officer 204, then 404.
- **Not checked:** two transactions racing each other. The in-transaction re-check is the same
  pattern as the W3D2 overview and W3D3 photo routes.

## Next up

W4D1-FE (`/officer/tasks`) uses these routes, plus `GET /api/projects/[id]/members` for the
assignee list. W4D2-FE ("My tasks" and the member tasks page) needs a cross-project "my tasks"
read, and uses `PATCH { status }` for the status dropdown.

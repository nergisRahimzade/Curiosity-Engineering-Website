# Handoff: W4D2-FE Frontend: member project tasks page and "My tasks"

**Branch:** `W4D2-FE` (stacked on `W4D2-BE`, PR #37)
**Plan task:** "Member project tasks page; 'My tasks' on the dashboard"
**Status:** Built. Lint and build pass. **Not tried in a browser with data**: Azure was unreachable
on Dec 13 and Nergis chose to test by hand.

## What's done

- **`/projects/[id]/tasks`** (`src/app/projects/[id]/tasks/`): people on the project and officers
  see every task: title, description, who it's assigned to, status and due date.
  - A task assigned to me shows a status dropdown that saves at once (`PATCH /api/tasks/[id]`
    with `{ status }`). Other tasks show the status as a badge.
  - **States:**
    - loading skeleton
    - empty ("This project has no tasks yet.")
    - "You're not on this project" (403)
    - "Project not found" (bad id, missing or archived)
    - `error.js` with Try again
    - a visitor is sent to `/login`
  - The tab title is always "Project tasks", so a private project's name never shows.
- **Dashboard** (`src/app/(member)/dashboard/page.js`):
  - **My tasks:** my tasks on live projects I'm still on, soonest due first. Each shows its
    project (a link to that project's tasks page) and has a status dropdown.
  - **My projects:** every project I'm on, with a "Lead" badge and a "Tasks" link.
  - The welcome line now only says RSVPs are coming.
- **Shared pieces:**
  - `src/components/tasks/TaskTable.js` (server) and `TaskStatusSelect.js` (client).
  - `src/lib/member-tasks.js` (server reads): `getProjectTasks`, `getMyProjects`.
  - "My tasks" reads `getMyTasks()` from `src/lib/tasks.js` (W4D2-BE), the same rule as `GET /api/me/tasks`.

**The status dropdown:**
- It's labelled "Status of <task title>".
- It's disabled while saving.
- It announces "Saving…", "Saved." or the error in a `role="status"` line.
- On a refusal it goes back to the saved status:
  - `401`: "log in again"
  - `403` / `404`: "can't change this task any more"
  - anything else: "try again"

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

- **"My projects" on the dashboard** isn't in the W4D2 task text, but the architecture's
  `/dashboard` row lists it, and members otherwise have no link to their project's tasks page.
- The dropdown shows only on tasks assigned to me, **also for officers**. Officers change other
  people's tasks on `/officer/tasks`.

## Things the next person should know

- **Files owned by W4D1/W3D2 code, changed here:**
  - `TASK_STATUS_TONES` moved from `src/app/officer/tasks/page.js` into
    `src/lib/task-validation.js`, so the badge colours are defined in one place.
  - `refusal()` in `src/lib/project-editor.js` is now exported.
  - `getProjectsILead()` also returns the user's `id`.
- `getProjectTasks()` repeats the `GET /api/tasks?projectId=` rules (membership first, then
  archived = not found). If one changes, change the other.

## Verification

- `npm run lint`: passes. `npm run build`: passes.
- **Not checked:** the pages against a database, phone layout, keyboard flow and axe. Please check:
  - as the sample member: dashboard My tasks / My projects; change a status; open
    `/projects/<id>/tasks`
  - as a member not on a project: that project's tasks page says "You're not on this project"
  - as a visitor: `/projects/<id>/tasks` sends you to `/login`

## Next up

W4D3-FE: the officer meeting notes and attendance page, using the W4D2-BE routes.

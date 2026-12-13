# Handoff: W4D1-FE Frontend: officer task assignment page

**Branch:** `W4D1-FE` (from `W4D1-BE` @ `27a1dc2`; merge PR #34 first)
**Plan task:** "Officer task assignment page"
**Status:** Done. Checked in a real browser against a throwaway local database; not yet against Azure (unreachable on Dec 13).

## What's done

**`/officer/tasks`** (`src/app/officer/tasks/page.js`), the plan's "Create and assign tasks" page:

- **Pick a project** with a plain GET form (`?project=<id>`). It works before JavaScript loads,
  and the URL can be bookmarked. Private projects are listed (marked "private"); archived ones aren't.
- **The task list** uses the shared `Table`: task (link to edit), assigned to, status badge (always
  with its word, the colour only repeats it), and due date.
- **The add/edit form** (`src/components/officer/TaskForm.js`) has title, description, assigned to,
  status and due date. "Assigned to" lists **only people on that project**, with leads marked.
  - New task → `POST /api/tasks`, then the new task's editor opens (`&edit=<id>`), like the W3D5 forms.
  - Edit → `PATCH /api/tasks/[id]` with only the changed fields.
  - **Delete task** asks first in the shared `Modal`, then `DELETE /api/tasks/[id]`, then shows
    "Task deleted." (`&deleted=1`).
- **States:**
  - Loading text while it reads.
  - Empty: "No tasks yet…", or "No active projects yet" with a link to Manage projects.
  - "Project not found" and "Task not found" for old or wrong links.
  - Errors: `src/app/officer/error.js` (W3D5) with Try again.
  - "Officer access required" for a demoted officer.
- **Officer home** lists Tasks as a fourth editor.

**Security:** `src/lib/officer-tasks.js` checks the officer role in the database (`requireOfficer`)
before reading anything, like `officer-content.js`. Every save goes through the W4D1-BE API, which
checks again (including that the assignee is on the project).

**Reused:** `useSaveForm` (W3D2-FE), so typed text survives failures, focus moves to the first
problem, and double submits are blocked. The browser check uses the API's own Zod schemas
(`src/lib/task-validation.js`).

## Setup

None.

## Decisions to check with the team

- After **creating** a task the editor for that task opens, like the W3D5 officer forms. If officers
  mostly add several tasks in a row, staying on an empty form may be nicer. Easy to change in
  `afterSave` in `TaskForm.js`.
- If the saved assignee has **left the project**, the form keeps them selected, marked "(no longer
  on this project)", so opening the form never silently changes who a task is for. Saving another
  field keeps them; picking someone else replaces them.

## Things the next person should know

- **Backend file touched (W4D1-BE, same author):** `taskOrder` moved into `src/lib/tasks.js`, so
  the page and `GET /api/tasks` sort tasks the same way.
- **No `router.refresh()` after `router.replace()`** in the delete flow: the extra refresh raced the
  navigation and dropped the "Task deleted." notice. `replace()` alone reloads the list (the page is
  dynamic).
- The table scrolls sideways on phones; that's the shared `Table`'s design (W2D1-FE).
- The footer still shows "Join / Log in" to logged-in users. It was like this before; the footer is
  the same for everyone (see `site.js`).

## Verification

- `npm run lint`: passes. `npm run build`: passes (`/officer/tasks` is a partial prerender, ◐).
- **Setup:** production build (`next start`, port 3100) against a throwaway local database
  (`npx prisma dev`), migrated and seeded with sample data, throwaway passwords. No Azure contacted.
- **Real browser** (headless Chrome driven by a scratch script, not committed), as the officer:
  - **Officer home** lists Tasks.
  - **Choosing a project** with the GET form works, and "Assigned to" holds exactly that project's people.
  - **An empty create** shows "Title is required." and focus moves to Title.
  - **Creating a task** (assigned, with a due date) opens its editor, and the new row shows "Sample Member · To do · Jan 20, 2027".
  - **Editing:** setting Done and clearing the due date saves, and the table updates. Saving with nothing changed says "No changes to save."
  - **Deleting:** the dialog asks first; then "Task deleted." shows and the task is gone. Its old link shows "Task not found", and an unknown project shows "Project not found".
  - **Demotion:** demoted while editing, the form says "You no longer have permission to edit this task" and keeps the typed text. After that, the page shows "Officer access required".
  - **An assignee who left the project** stays selected, marked.
  - **A member** opening `/officer/tasks` is sent away by `proxy.js`.
  - **axe-core** (WCAG 2.1 AA + best practices) on the new-task and edit-task views: 0 violations. No browser console errors.
  - **Screenshots** at 1280px and 390px: the layout holds; the table scrolls sideways on the phone.
- The demotion and left-the-project checks changed the database directly. They passed on the final
  API code; later reruns skipped them because the local test database dropped the extra connection.

## Next up

W4D2-FE: the member project tasks page (`/projects/[id]/tasks`) and "My tasks" on the dashboard.
Use `GET /api/tasks?projectId=` and a status dropdown that sends `PATCH /api/tasks/[id] { status }`
(only the assignee may). `TASK_STATUS_LABELS` in `task-validation.js` gives the words for the dropdown.

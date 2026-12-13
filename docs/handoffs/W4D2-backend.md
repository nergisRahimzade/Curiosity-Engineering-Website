# Handoff: W4D2-BE Backend: meeting notes and attendance APIs, plus "My tasks"

**Branch:** `W4D2-BE` (from `W4D1-FE` @ `f1aa3ff`, which reaches `main` through PR #36)
**Plan task:** "Meeting notes API and attendance API (officer only)"
**Status:** Built. Lint and build pass. **Not run against a database**: Azure was unreachable on
Dec 13 and Nergis chose to test by hand instead of using a throwaway local database.

## What's done

All routes are officer only, except `GET /api/me/tasks`.

| Route | Request | Reply |
| --- | --- | --- |
| `GET /api/events/[id]/notes` | | `200 { notes }`, newest first |
| `POST /api/events/[id]/notes` | `{ content }` | `201 { note }` |
| `PATCH /api/events/[id]/notes/[noteId]` | `{ content }` | `200 { note }` |
| `DELETE /api/events/[id]/notes/[noteId]` | | `204` |
| `GET /api/events/[id]/attendance` | | `200 { attendance }`, by name |
| `PUT /api/events/[id]/attendance/[userId]` | `{ status: "present" \| "absent" }` | `200 { attendance }` |
| `DELETE /api/events/[id]/attendance/[userId]` | | `204` |
| `GET /api/me/tasks` (any signed-in user) | | `200 { tasks }` |

**Reply shapes:**
- A note: `{ id, eventId, content, createdAt, author: { id, name } }`.
- An attendance row: `{ eventId, userId, name, status, statusLabel }`.
- "My tasks": the W4D1 task shape plus `project: { id, title }`.

**Errors:** `400 { error: "Invalid note details." / "Invalid attendance details.", errors }`,
`401`, `403`, `404` ("Event not found.", "Note not found.", "User not found.",
"Attendance mark not found."), `500` "Unable to load or save meeting records.".

**The rules (Nergis, Dec 13):**
- **Notes only on project meetings.** A note for any other event type gets a `400` on `eventId`.
- **Attendance on general and project meetings.** Conferences and competitions get a `400`.
- **Officers may edit and delete notes.** The author stays the officer who wrote the note.
  An `authorId` in the body is rejected (the schemas are `.strict()`).
- **One mark per person per meeting.** `PUT` creates or replaces it (the table's key is event + user).
  Any existing user can be marked, not only club members of a project.
- **Sensitive writes:** every write locks the event row, re-reads the officer role in the same
  transaction, then saves. A demoted officer gets `403`.
- Edits and deletes of existing notes and marks skip the event-type check. If an officer later
  changes an event's type, its old records can still be fixed or removed.
- A note id from another event is "not found".
- **"My tasks"** lists tasks assigned to me on projects that aren't archived and that I'm still
  on, soonest due first. The rule is `getMyTasks()` in `src/lib/tasks.js`. The W4D2-FE dashboard
  calls it directly.

**Files:**
- `src/lib/meeting-validation.js`: allowed event types, attendance statuses and Zod schemas (browser-safe).
- `src/lib/meetings.js`:
  - selects and `toNote` / `toAttendance`
  - replies
  - `checkEventExists`, and the event locks `lockNoteEvent`, `lockAttendanceEvent`, `lockAnyEvent`
- The four route files under `src/app/api/events/[id]/notes/` and `.../attendance/`, plus `src/app/api/me/tasks/route.js`.
- `src/lib/permissions.js`: **auth file.** `recheckOfficer` moved here from `tasks.js`, unchanged,
  because meetings need it too. `tasks.js` re-exports it.
- `scripts/check-roles.mjs`: 11 rows added.

## Setup

None: no new env vars, packages or migrations. The tables already exist (W1D4).

## Decisions to check with the team

- **Beyond the plan's W4D2-BE text:** `GET /api/me/tasks`. The plan's W4D2-FE "My tasks" dashboard
  needs a cross-project read, and the W4D1 tasks API only lists one project at a time.
- No list of users for an attendee picker yet. W4D3-FE (meeting notes/attendance page) will need
  one, e.g. `GET /api/users` (officer only, names only).

## Things the next person should know

- **Lock order:** note edits/deletes lock the event first, then the note. Keep that order.
- Deleting an event with notes or attendance is refused by the database (`onDelete: Restrict`):
  `DELETE /api/events/[id]` already answers that with `409`.

## Verification

- `npm run lint`: passes. `npm run build`: passes.
- A scratch Node check (not committed) of the Zod schemas: 8 of 8 pass. It checked:
  - trimming
  - a blank note
  - an extra key
  - a note over 20,000 characters
  - present / late / empty attendance
- **Not run:** `scripts/check-roles.mjs` and any request against a database. Azure was unreachable
  (P1001), and Nergis will test by hand. Expected results for the new rows:
  - notes and attendance: visitor `401`, member and lead `403`, officer `200` / `400` / `404`
  - my tasks: `401` for visitors, `200` for everyone else

## Next up

- **W4D2-FE:** the member project tasks page and "My tasks" on the dashboard (stacked on this branch).
- **W4D3-FE:** the officer meeting notes/attendance page uses these routes.

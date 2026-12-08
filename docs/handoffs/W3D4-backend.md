<!-- W3D4-BE: Events API handoff. -->
# Handoff — W3D4-BE Backend: events API

**Branch:** `W3D4-BE` (from `main` @ `a80c8ae`)
**Plan task:** "Events API: list (public); create, edit, delete (officer)"
**Status:** Implemented locally. Lint, build, validation checks and visitor HTTP checks pass.
Signed-in (member/officer) checks against a database are still pending. Not committed or pushed.

## What's done

| Route | Who | Request | Response |
| --- | --- | --- | --- |
| `GET /api/events` | Anyone | Optional query: `from`, `to` (ISO times with a zone), `type` (event type), `limit` (1–200) | 200 `{ events }`, soonest first |
| `GET /api/events/[id]` | Anyone | — | 200 `{ event }` or 404 |
| `POST /api/events` | Officer | `{ title, type, startsAt, endsAt, location?, projectId? }` | 201 `{ event }` |
| `PATCH /api/events/[id]` | Officer | Any of the same fields; `null` clears `location` / `projectId` | 200 `{ event }` |
| `DELETE /api/events/[id]` | Officer | — | 204 (no body); 409 if the event has history (see below) |

Event shape (every route, via `toEvent()` in `src/lib/events.js`):

```json
{ "id": 1, "title": "Welcome meeting", "type": "general_meeting", "typeLabel": "General meeting",
  "startsAt": "2027-01-13T02:00:00.000Z", "endsAt": "2027-01-13T03:00:00.000Z",
  "location": "Room 101", "projectId": null, "project": null }
```

- Errors: 400 `{ error, errors }` with the Zod issues (bad ID, body or query), 401 not logged in,
  403 not an officer, 404 no such event, 409 delete refused, 500 generic message (only the error code is logged).
- Officer routes check the role in the database first (`requireOfficer`), then validate. All
  responses use `Cache-Control: no-store`, like the other APIs.
- Files: `src/lib/events.js` (reads + `toEvent()` + type labels, no Zod, so server pages can import it),
  `src/lib/event-api.js` (Zod schemas, project check, responses), `src/app/api/events/route.js`,
  `src/app/api/events/[id]/route.js`.
- Changed `readBody()` in `src/lib/project-api.js` (W3D1) to take an optional third argument, so event
  errors don't say "Invalid project details.". Projects and activities work as before.

## Setup

Nothing new: no packages, no migration (the `events` table came in W1D4), no env variables.

## Decisions to check with the team

1. **Delete vs. "nothing important is deleted".** The plan says officers can delete events. The
   archive rule names only projects and expenses, so delete really deletes. But the schema uses
   `onDelete: Restrict`, so an event that has meeting notes, attendance, an RSVP form or sent reminders
   can't be deleted: the API answers **409** and the history stays. Is that what we want, or should
   events get an `archived` flag too?
2. **Events of private projects are public.** The architecture says everyone can see events. A private
   or archived project's title is hidden (`project: null`), but `projectId` (just the number) is still
   returned so the officer edit form can show the link. Should events of private projects be hidden instead?
3. **Times need a time zone** (`2027-01-12T18:00:00-08:00` or `…Z`, seconds included). A bare
   `datetime-local` value like `2027-01-12T18:00` is rejected, because the server can't tell Pacific from UTC.
   The frontend can send `new Date(value).toISOString()`.
4. **End must be after start** (strictly, so zero-length events are refused).
5. **Linked project must exist and not be archived.** A `project_meeting` doesn't *have* to have a
   project. The plan doesn't say, so I didn't add that rule.
6. **List filters go beyond the plan's "list".** They're there for the calendar's month view
   (`from`/`to`) and Home's "next 3 events" (`from=now&limit=3`). `from` keeps events that are still
   running (ends at/after `from`); `to` keeps events that start before `to`. There's no default limit
   (a club calendar is small); add one if the list grows.
7. Text limits: title 200, location 300 characters (implementation choices).

## Things the next person should know

- **Rescheduling after reminders (for W5D2-BE):** `notification_log`'s key is (event, user, kind).
  If an officer moves an event after a reminder went out, the reminder job will skip it. The reminders task should decide whether a reschedule clears or ignores old log rows.
- PATCH locks the event row (`FOR UPDATE`) so two officers editing at once can't save an end before
  the start, the same pattern as the W3D1 project PATCH.
- Event IDs reuse `parseProjectId()` (same whole-number rule), imported as `parseId`.

## Frontend impact

Owner: Coby (W3D4-FE calendar, W3D5-FE officer forms). No frontend files changed.
- Server components can call `getEvents({ from: new Date(), limit: 3 })` (Home) or
  `getEvents({ from, to, type })` (calendar) directly. They read at request time, so wrap them in Suspense.
- Show `typeLabel` as the text label for each type (architecture: not colour alone). Format
  `startsAt`/`endsAt` in `America/Los_Angeles`, like Home's `formatEventTime`.
- `src/lib/sample-home.js` can be replaced with `getEvents()` in W3D4-FE.

## Verification

- `npm run lint`: passes.
- `npm run build`: passes; `/api/events` and `/api/events/[id]` are listed as dynamic routes.
- Throwaway Node checks (scratchpad, not committed) against the real `event-api.js` / `events.js`: valid
  bodies, trimming, `""` location → null, missing zone, end ≤ start, bad type, string/0/too-large
  `projectId`, unknown fields, empty PATCH, PATCH with swapped times, query `limit`/`type`/`from`/`to`
  rules, and `toEvent()` hiding private/archived project titles. All pass.
- Local `next start` as a visitor: POST/PATCH/DELETE → 401; bad IDs (`abc`, `0`, `2147483648`) → 400;
  bad `limit`, `type`, date-only `from`, `from` after `to` → 400; PUT → 405.
- `GET /api/events` against the Azure dev database: the connection timed out (P1008, same as earlier
  handoffs), so the API answered the generic 500 and logged only the code. The local `.env` has no
  `JWT_SECRET`, so signed-in checks weren't possible.
- **Pending before merge:** with a reachable database and `JWT_SECRET`, test list/get with rows, member →
  403 on writes, officer create/edit/delete, 404 on a missing event, 409 on deleting an event with
  attendance, private-project title hidden, and concurrent PATCHes.

## Next up

W3D5-BE: seed realistic projects, events and activities, and test every route as visitor, member,
lead and officer. That covers the pending role checks above.

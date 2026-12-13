# Handoff: W4D3-FE Frontend: officer meeting page (notes and attendee list)

**Branch:** `W4D3-FE` (from `W4D3-BE`, PR #40. It only needs the W4D2-BE routes, which are on `main`.)
**Plan task:** "Officer meeting page: notes and attendee list"
**Status:** Built. Lint and build pass. **Not tried in a browser with data**: Azure was unreachable
on Dec 13 and Nergis tests by hand.

## What's done

- **`/officer/meetings`:** every general and project meeting, split into Upcoming (soonest first)
  and Past (most recent first). Each one links to its own page. Officer home has a new "Meetings" row.
- **`/officer/meetings/[id]`** (architecture: "Meeting notes + attendee list"):
  - **Attendance**, for general and project meetings:
    - Every club account (names only) is listed with a dropdown: Not marked / Present / Absent.
    - A change saves at once: `PUT .../attendance/[userId]` or `DELETE` for Not marked.
    - A live count ("3 present · 1 absent · 12 not marked") sits above the table.
    - For a project meeting, the project's people come first, with an "On project" badge.
  - **Meeting notes**, for project meetings only (Nergis, Dec 13):
    - Add (textarea), edit inline, and delete after a confirm dialog.
    - Newest first, with the author and the Pacific time.
    - A general meeting says notes are kept for project meetings only.
  - **States:**
    - loading skeleton
    - not found: a bad id, a missing event, or a conference/competition
    - "Officer access required"
    - a visitor is sent to `/login`
    - `app/officer/error.js` covers a failed read
- **Files:**
  - `src/app/officer/meetings/page.js` and `src/app/officer/meetings/[id]/page.js`
  - `src/components/officer/MeetingNotes.js` and `src/components/officer/AttendanceList.js` (client)
  - `src/lib/officer-meetings.js` (server reads): `getOfficerMeetings`, `getOfficerMeeting`
  - `src/app/officer/page.js`: the Meetings row

**How saving works:**
- **Text is kept on a failed save:** the note's text stays, focus goes back to the box, and the
  reason is shown (401 / 403 / 404 / network / server).
- **Empty notes are stopped early,** in the browser, with the API's own Zod schema.
- **Announcements:** "Note added.", "Saved." and the counts are announced with `role="status"` /
  `aria-live` without moving focus.
- **Labels:** each dropdown is labelled "Attendance for <name>". Each Edit/Delete button names the
  note's author and time.

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

- **The attendee list reads club accounts straight from the database on the server** (names only,
  officers only). There's no new users API: W5D4-BE ("Members and roles API") is where one belongs.
- **Everyone is listed,** not only the project's people, so a visitor from another project can be
  marked too. With a big club this list gets long; a search box could come in the W5 polish week.
- **Officers see private project titles** on these pages; the public calendar still hides them.

## Things the next person should know

- **Same data as the API:** the notes and attendance on the page use the same selects and shapes
  as the W4D2-BE routes (`meetings.js`), so the page and the API never disagree.
- **Clearing a mark:** setting "Not marked" on a mark that's already gone (404) still counts as
  done, because the result is the same.

## Verification

- `npm run lint` and `npm run build` pass.
- **Not checked** (no database): the pages with data, phone layout, keyboard flow, axe. Please try:
  - as the officer: `/officer/meetings`, then open "Website Sprint Review" (a project meeting):
    - mark people present, absent and not marked
    - add, edit and delete a note
  - open "Spring Kickoff Meeting" (a general meeting): attendance only
  - as a member: `/officer/meetings` should be refused

## Next up

W4D4-FE: the expense log page with budget remaining (W4D3-BE routes).

<!-- W3D4-FE: Public calendar and live Home event feed handoff. -->
# Handoff — W3D4-FE Frontend: calendar and phone list

**Branch:** `W3D4-FE` (from `main` @ `cf03742`, including merged PR #29)
**Plan task:** "Calendar page with a calendar library, plus a list view for phones"
**Status:** Implemented and verified on `W3D4-FE`. Lint, production build, date checks, browser checks, focused review regressions and four-role public-read checks pass. See the PR description for commit details.

## What's done

- `/calendar`: static heading and Pacific-time explanation; events stream through Suspense from `getEvents()` (W3D4-BE). A database failure reaches `error.js` with a useful message and keyboard-operable **Try again**, rather than an empty list.
- `CalendarData.js` reads public events on the server. Only serialized event data and the backend's four type labels cross into the client; no Prisma, authentication secrets or storage code enter the calendar bundle.
- `EventCalendar.js`: labeled type filter; Previous / Today / Next month; live result count; distinct empty-month and empty-filter states. Month and filter control both views. All events are loaded once per page request, preserving the backend's start-time/id order. The grid uses a numeric ID tie-breaker, so simultaneous events sort 9 before 10.
- `MonthGrid.js`: FullCalendar month grid on screens at least 768px wide, loaded dynamically only when needed. Desktop users can hide it. Each event has a time, title and text type label; selecting it jumps to and focuses its complete details below. Long grid titles are limited to two visual lines; the full title remains in the link text and detail list. Multi-day continuations say **Continues**.
- `EventDetails.js`: semantic list on every width, with full title, type, start/end dates and zone labels, location (or "Location to be announced"), and a project link only when the backend supplies a public project object. A numeric `projectId` alone never creates a link or reveals a title.
- `calendar.css` maps the calendar's classic theme to existing site tokens. Geist and the white/black/blue palette remain consistent with PR #29 and the shared components.
- `src/lib/calendar.js`: browser-safe Pacific formatting, month arithmetic and overlap filtering. Events ending exactly at a month's opening midnight are excluded; events continuing into the month are included. UTC offsets are derived from the time-zone database, including DST.
- Home's **Next events** now reads the next three real events (`getEvents({ from: now, limit: 3 })`) behind its own Suspense boundary. A failed read leaves the introduction/projects visible and shows an event-specific message. Each Home event links to `/calendar?event=<id>#calendar-event-<id>`; the server chooses its Pacific month from the already-loaded public events. A regular link starts a fresh navigation so revisiting an event cannot restore a different month previously browsed in Next's retained calendar. Invalid, repeated or removed IDs fall back to the current month. The sample banner and unused `sample-home.js` are removed. `connection()` precedes the clock read, as required by Next's Cache Components.

## Setup

- `npm ci`, then `npx prisma generate` after cloning, as before.
- New dependencies: `@fullcalendar/react` **7.1.5** and its required peer `temporal-polyfill` **1.0.7** (exact versions). FullCalendar is named in the architecture's Calendar section. Version 7 includes the day-grid/theme entry points and named-time-zone support; no separate day-grid or Luxon plugin is installed. See the [v7 React guide](https://fullcalendar.io/docs/react).
- No new environment variables, migrations, API routes or backend changes.

## Decisions and plan boundaries

- The club-sized dataset is read once, consistent with the backend's existing unlimited list. If it grows substantially, switch to bounded API reads per visible month; do not silently truncate events.
- Keep complete details below the desktop grid as an accessible alternative and the default phone view, rather than introducing a second detail modal.
- Home's event connection follows the W2D4-FE/W3D4-BE handoff, which explicitly assigns replacement of sample events to this task.
- Officer creation/editing, an officer add-event action and RSVP remain future tasks (W3D5-FE / Week 4). No link to an unimplemented officer event form is added.
- Events linked to private projects remain public because that is the existing W3D4-BE contract; their project titles stay hidden. The backend handoff's policy questions are unchanged.
- Next's streamed request-time content and the interactive controls require JavaScript. The list is server-rendered, but a disabled-JavaScript browser cannot reveal the streamed boundary. This is documented rather than claiming a no-JavaScript fallback.

## PR #29 review

Reviewed the merged diff's activities page, error handling, photo rendering, shared uploader, project editor integration and style-guide demo. No actionable defect found in the changed frontend source. This was a source review, not a new Azure storage verification. PR #29's handoff still records successful uploads as mocked and real Azure photo delivery as pending.

## Verification

Run on 2026-12-11, after the final code change:

- `npm run lint`: exit 0, no problems.
- `NEXT_TELEMETRY_DISABLED=1 npm run build`: exit 0; Home and `/calendar` are partial prerender routes. Build works without database credentials.
- `git diff --check`: exit 0.
- Throwaway Node assertions: **14 passed**, exercising Pacific/UTC year boundaries, December↔January navigation, March/November midnight offsets, events spanning months, exact-end boundaries, type filtering, and both DST transitions. The first run failed before the helper existed, then passed against the implementation.
- **Real local integration:** production `next start` on port 3104 with a disposable PGlite PostgreSQL engine (the installed Prisma dependency), repository SQL migrations, eight event fixtures, public/private projects, and local member/lead/officer accounts. No Azure database or storage was contacted; no event API responses were mocked. PGlite was configured for UTC and multiple TCP connections after its initial defaults caused fixture timestamp/connection failures. Those were test-environment issues, not frontend workarounds.
- **Browser:** headless Chrome, Tokyo and New York browser time zones. Grid and list show Pacific dates/times, including a UTC Jan 1 event on Pacific Dec 31. Checked filtering, clear filter, month/year changes, Today, multi-month overlap, continuation labels, keyboard activation/focus on linked details, hide/show grid, complete long titles/locations, missing location and public-project links.
- **DST in the real UI:** spring event displays `1:30 AM PST – 3:30 AM PDT`; fall event displays `1:30 AM PDT – 1:30 AM PST`.
- **Responsive:** 320, 375, 390, 768 and 1280px; no horizontal overflow. Below 768px the grid and its toggle are absent; phone navigation/filtering still work. Screenshot review caught and fixed the toggle's responsive wrapper.
- **Accessibility:** axe WCAG A/AA/2.1 AA checks report **0 violations** on desktop calendar, phone calendar, Home, and the calendar error screen. A real screen reader has not been tested.
- **Actual empty/error paths:** temporarily emptied the disposable events table for empty states; temporarily renamed it to make the actual database read fail. Calendar shows its error boundary, not an empty calendar; Home keeps its introduction and displays a local event failure. Restored the table and pressed Enter on **Try again**: the list returned. React's two expected server-boundary exceptions during the induced outage were distinguished from unexpected errors ([React error 419](https://react.dev/errors/419)); no unexpected browser errors were observed.
- **Four roles:** visitor, member, project lead, officer: real `/api/auth/me` session checks; calendar 200; public event API 200/no-store with all eight fixtures; seeded UTC instant preserved; private-project title absent from HTML and `project: null` in API output.
- Home shows the next three real fixture events in order; no sample banner/data; real empty and failure states verified.
- **Second review:** reproduced and fixed two gaps before commit: same-time grid ordering used string IDs (10 before 9), and Home links always opened the current month. Five focused browser regressions now pass: numeric ordering, future-event month/details, repeat Home visits after browsing another month, direct event links on phones, and safe fallback for malformed/repeated/missing event IDs.
- Scratch verifiers: `/tmp/w3d4-fe/check-calendar.mjs`, `browser-check.cjs`, `role-check.mjs`, `review-check.cjs`. They are temporary checks, not a new committed test runner (per AGENTS.md). Test processes stopped and disposable database removed after checks.
- **Not verified:** Azure integration, Safari/Firefox, a physical phone, a real screen reader, or large-calendar performance.

## Next up

W3D5-FE: officer forms to add and edit projects, activities and events. Use the existing event API and its zone-aware timestamp contract. Reuse PR #29's `ImageUpload` for saved activities. Calendar event labels come from `events.js`; don't duplicate the mapping in client components.

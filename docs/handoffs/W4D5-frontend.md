<!-- W4D5-FE: RSVP form builder and fill page handoff. -->
# Handoff: W4D5-FE Frontend: RSVP form builder and fill page

**Branch:** `W4D5-FE` (from `W4D5-BE` @ `d1935c0`, because it uses the responses API)
**Plan task:** "RSVP form builder (officer) and RSVP fill page (member)"
**Status:** Done. Checked in headless Chrome against a throwaway local database; not yet against Azure.

## What's done

| Page | Who | What |
| --- | --- | --- |
| `/officer/rsvp` | Officers | Every form, newest event first, with Open/Closed and the response count. "New RSVP form". |
| `/officer/rsvp/new` | Officers | The builder: event (upcoming events without a form), title, optional closing time (Pacific), questions. |
| `/officer/rsvp/[formId]` | Officers | The same builder for editing, delete (only while nobody has answered), and the responses. |
| `/rsvp/[formId]` | Anyone logged in | The fill page: answer, or change my answers. Closed forms show my answers as text. |
| `/dashboard` | Anyone logged in | New "My RSVPs" section: forms for events that haven't ended, with Answered / Not answered / Closed. |
| `/officer` | Officers | New "RSVP forms" row. |

**Builder** (`src/components/officer/rsvp/RsvpFormBuilder.js`):
- Each question has a label, an answer type (text, or pick one option), options one per line, and
  "Members must answer". Move up/down and Remove, with the move announced in the status line.
- The browser checks with the API's own Zod schemas (`rsvp-validation.js`) first, then focuses the
  first wrong field. API `400` errors land on the same fields.
- An edit sends only what changed (`PATCH`). Once anyone has answered, the questions show
  read-only with the reason; title and closing time still save.
- Closing time uses the events form's Pacific/DST helpers (`pacificInput`, `pacificInstant`),
  including the "which occurrence?" choice in the repeated autumn hour.

**Responses** (`RsvpResponses.js`): a count per option for each choice question, then a table
with one column per question (scrolls sideways on phones, like every `Table`).

**Fill page** (`src/components/rsvp/RsvpFillForm.js`): one input per stored question. Choice
questions are radio buttons in a `<fieldset>` + `<legend>`; an optional one has "Clear choice".
"RSVP saved" is announced with `role="status"`. Errors go under their question and focus moves there.

**Server reads:** `src/lib/officer-rsvp.js` (officer role checked in the database before any read)
and `src/lib/member-rsvp.js` (login checked first; loads only my own answer). They reuse the
API's selects and `toForm`/`toResponse`, so pages and API show the same thing.

**Other new files:** `src/lib/rsvp-forms.js` (builder ↔ API question JSON, error mapping, failure
messages), `src/lib/send-json.js` (a shared `fetch` wrapper, like `MeetingNotes`' local one),
`src/app/(member)/rsvp/[formId]/error.js`.

## Setup

None: no new packages, env vars or migrations. `/rsvp/:path*` was already in `proxy.js`'s matcher.

## Decisions to check with the team

- **"My RSVPs" on the dashboard is beyond the W4D5 row**, from the architecture's dashboard
  description ("my upcoming RSVPs"). Without it members have no way to reach `/rsvp/[formId]`.
  The officer form page also shows the link to share.
- **A new form starts with "Will you attend?" (Going / Not going, required)**, so the common case is
  one click. Officers can change or remove it.
- **Officers see private project titles** on their RSVP pages (as on `/officer/meetings`).
  Members see the event the public way (`toEvent`).
- The responses table shows names only, no emails, matching the API.

## Things the next person should know

- The builder finds focus targets with `data-field="…"` attributes at event time, not refs in
  render: the React Compiler lint (`react-hooks/refs`) refuses ref callbacks built in render.
- `getEventsWithoutForm` reads the clock **after** the officer check. Reading `new Date()` before
  any request data makes `next build` fail with cacheComponents ("blocking-prerender-current-time").
- After creating a form the builder stays locked while the new page loads, so Enter can't create
  a second one (the API would answer 409 anyway).
- **Already on `main`, not changed here:** axe reports `landmark-unique` on `/dashboard`, because
  the W4D2-FE "My tasks" section and its table's caption are both "My tasks". Hiding the table's
  region label or renaming the caption would fix it.

## Verification

- `npm run lint`: passes. `npm run build`: passes (the new pages stream behind Suspense, ◐).
- **Throwaway local database** (`npx prisma dev --name w4d5-test`, migrated and seeded with sample
  data, throwaway passwords), production build on port 3100. No Azure contacted.
- **Headless Chrome** driven by a scratch script over the DevTools protocol (not committed):
  **34 of 35 checks pass**; the one failure is the `landmark-unique` issue above, already on `main`.
  - Officer: home row; list with badges; empty create focuses the event error and shows the
    title error; duplicate options error focused; add/move/remove questions with focus and
    announcements; create opens the form page with "RSVP form created."; "No changes to save.";
    an edit saves and shows the trimmed title; delete through the dialog returns to the list
    with "RSVP form deleted.".
  - Member: the dashboard lists the open form as "Not answered", then "Answered"; the fill page
    draws a fieldset and a text box; a missing required answer focuses the first radio; sending
    saves and shows trimmed text; reload is prefilled with "Save changes"; changing answers
    saves; the closed seeded form shows the read-only view; a missing form shows "not found";
    `/officer/rsvp` sends a member to `/`.
  - Officer again: the responses table, the per-option count and the locked questions; no
    delete button once someone has answered.
  - axe-core (WCAG 2.1 AA + best practice): 0 violations on the list, builder (new and edit with
    responses) and fill page. No browser console errors.
  - 375px wide: no sideways page scroll on the fill page, dashboard and officer form page.
- **Not checked:** Azure, Safari/Firefox, real phones, a real screen reader, the DST occurrence
  choice in the browser (it reuses the events form's helpers).

## Next up

- **W5D1-FE:** officer members page. Nothing here depends on it.
- Later: an RSVP link from the calendar's event details would help members find forms too.

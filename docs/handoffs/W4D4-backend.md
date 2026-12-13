# Handoff: W4D4-BE Backend: RSVP forms API

**Branch:** `W4D4-BE` (from `W4D3-FE`, PR #41)
**Plan task:** "RSVP forms API: officers create forms with questions stored as JSON"
**Status:** Built. Lint and build pass. **Not run against a database**: Azure was unreachable on
Dec 13 and Nergis tests by hand.

## What's done

| Route | Who | Request | Reply |
| --- | --- | --- | --- |
| `GET /api/rsvp` | Officers | | `200 { forms }`, newest event first |
| `POST /api/rsvp` | Officers | `{ eventId, title, questions, closesAt? }` | `201 { form }` |
| `GET /api/rsvp/[formId]` | Anyone logged in | | `200 { form }` |
| `PATCH /api/rsvp/[formId]` | Officers | `{ title?, questions?, closesAt? }` | `200 { form }` |
| `DELETE /api/rsvp/[formId]` | Officers | | `204` |

**A form in a reply** (`toForm()` in `src/lib/rsvp.js`) looks like this:

```
{ id, eventId, title, questions, closesAt: ISO | null, isOpen,
  event: { id, title, type, typeLabel, startsAt, endsAt, location },
  responseCount }   // responseCount for officers only
```

**Questions** (Nergis, Dec 13): two kinds, stored as JSON, as in the plan.

```
{ "label": "Dietary needs?", "type": "text", "required": false }
{ "label": "Will you attend?", "type": "choice", "options": ["Going", "Not going"], "required": true }
```

- A form has 1 to 30 questions.
- A choice question has 2 to 20 options, and no two can be the same.
- `required` may be left out; that means `false`, which keeps the seeded form valid.
- Replies always include `required`.

**Errors:**
- `400 { error: "Invalid RSVP form details.", errors }`
- `401`, `403`
- `404`: "RSVP form not found."
- `409`:
  - a second form for the same event
  - changing the questions after someone answered
  - deleting a form that has answers
- `500`

**The rules:**
- **One form per event** (unique `event_id`). Any event type can have one.
- **Questions lock once anyone answers,** because answers are stored in question order. The title
  and closing time can still change: set a future `closesAt`, or `null`, to reopen a form.
- **Delete only while nobody has answered.** Otherwise, close the form.
- **Closed forms** (`closesAt` in the past) can still be read, with `isOpen: false`, so the fill
  page can say "closed".
- **Sensitive writes:** every write locks the form row, counts its responses and re-reads the
  officer role in the same transaction.
- **Private project titles:** the event in a reply follows the public rules (`toEvent`), so a
  private project's title isn't shown to members.

**Files:**
- `src/lib/rsvp-validation.js`: question types and Zod schemas. Browser-safe, for the W4D5-FE builder.
- `src/lib/rsvp.js`: `toForm`, `isOpen`, the replies, and `lockForm`.
- `src/app/api/rsvp/route.js` and `src/app/api/rsvp/[formId]/route.js`.
- `scripts/check-roles.mjs`: 7 rows added. `findIds` now reads the seeded form through the API.

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

- **Members can read any form by its id,** whatever the event. The plan says "members can fill".
  If project-meeting forms should be for the project's people only, add that check here.

## Things the next person should know

- **W4D5-BE (responses):** before saving a response, lock the form with `lockForm` (or the same
  `FOR UPDATE`). That stops a response landing just as an officer changes the questions.
- **Checking answers (W4D5-BE):** build the check from the stored questions:
  - one answer per question, in order
  - a required question must have an answer
  - a choice answer must be one of the options

## Verification

- `npm run lint` and `npm run build` pass.
- A scratch Node check of the schemas (not committed) passed 15 of 15. It covered:
  - the seeded questions
  - `closesAt` (default `null`, with an offset, without an offset)
  - no questions, one option, duplicate options, an unknown type, options on a text question
  - `required`, a blank label, an extra key
  - an empty update, changing `eventId`, reopening a form
- **Not run:** `scripts/check-roles.mjs`, and any request against a database.

## Next up

- **W4D5-BE:** the RSVP responses API.
- **W4D5-FE:** the form builder (officer) and the fill page (member).

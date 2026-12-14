# Handoff: W4D5-BE Backend: RSVP responses API

**Branch:** `W4D5-BE` (from `main` @ `bd0f0ac`)
**Plan task:** "* RSVP responses API: one response per user per form; responses list for officers"
**Status:** Done. Checked against a throwaway local database; not yet against Azure.

## What's done

| Route | Who | Request | Reply |
| --- | --- | --- | --- |
| `GET /api/rsvp/[formId]/response` | Anyone logged in | | `200 { response }`, or `{ response: null }` before answering |
| `PUT /api/rsvp/[formId]/response` | Anyone logged in | `{ answers: [...] }` | `201 { response }` the first time, `200` when changing it |
| `GET /api/rsvp/[formId]/responses` | Officers | | `200 { form, responses }`, oldest answer first |
| `GET /api/me/rsvps` | Anyone logged in | | `200 { forms }`: forms whose event hasn't ended, soonest first, each with `answered` |

**A response** (`toResponse()` in `src/lib/rsvp.js`):

```
{ id, formId, user: { id, name }, answers: [string | null, ...], createdAt: ISO }
```

`answers` line up with the form's questions; `null` = left blank. Officers get the name only,
not the email.

**Answers** (`answersSchemaFor(questions)` in `src/lib/rsvp-validation.js`, browser-safe):
- Exactly one answer per question, in order.
- A required question needs an answer. Blank text (`""`, spaces) is saved as `null`.
- A choice answer must be one of the options. Text is trimmed, at most 2000 characters.
- Errors point at `["answers", index]`, so a page can show each message under its question.

**Errors:**
- `400 { error: "Invalid RSVP answers.", errors }` (bad body, or answers that don't fit the questions)
- `401`, `403` (only `/responses`)
- `404`: "RSVP form not found."
- `409`: the form is closed (`closesAt` passed)
- `500`

**The rules:**
- **One response per user per form**: the existing unique `(form_id, user_id)` key. Saving
  again replaces the answers (upsert); it never adds a second row.
- **Locked while saving:** `PUT` locks the form row with W4D4's `lockForm` before reading the
  questions and closing time, so an officer can't change either in between. Two saves at once
  from the same person queue up behind that lock.
- **Members see only their own** response (architecture, `rsvp_responses`). `/api/me/rsvps`
  loads only the caller's own response per form.

**Files:**
- `src/lib/rsvp-validation.js`: `responseBodySchema`, `answersSchemaFor`.
- `src/lib/rsvp.js`: `readQuestions` (moved out of `toForm`), `responseSelect`, `toResponse`,
  `getMyResponse`, `getMyRsvps`, `invalidResponse`, `FORM_CLOSED`.
- `src/app/api/rsvp/[formId]/response/route.js`, `src/app/api/rsvp/[formId]/responses/route.js`,
  `src/app/api/me/rsvps/route.js`.
- `scripts/check-roles.mjs`: 8 rows added.

## Setup

None: no new env vars, packages or migrations (the table and unique key came in W1D5).

## Decisions to check with the team

- **Members can change their answers until the form closes.** The plan says "one response per
  user per form"; this keeps one row and lets someone switch from "Going" to "Not going".
  If answers should be final, make the `PUT` refuse an existing response with `409`.
- **No "changed at" time.** `rsvp_responses` has only `created_at`, which stays the time of the
  first answer. Showing "last changed" would need an `updated_at` column (a migration).
- **`GET /api/me/rsvps` is beyond the W4D5 row.** The architecture's dashboard lists "my upcoming
  RSVPs", and members need a way to find the fill page, so W4D5-FE uses it.
- **No withdraw (DELETE) for members.** Answer "Not going" instead, or ask an officer.
- As in W4D4: any logged-in person can read and answer any form, including project-meeting forms.

## Things the next person should know

- `answersSchemaFor` runs in two steps on purpose: `responseBodySchema` checks the shape before the
  database is touched; the per-form check runs inside the transaction, after the lock, against
  the questions as they are at that moment.
- The seeded form closed on Dec 1, 2026, so answering it gives `409`. `check-roles.mjs` relies on
  that to send a valid answer without saving anything.

## Verification

- `npm run lint`: passes. `npm run build`: passes; the three new routes are listed.
- **Throwaway local database** (`npx prisma dev --name w4d5-test`, `prisma migrate deploy`,
  `prisma db seed` with sample data and throwaway passwords), production build on port 3100.
  No Azure contacted.
- `node scripts/check-roles.mjs`: **all 70 rows match the plan**, the 8 new rows included.
- Scratch answer-rule check (not committed): 11/11 (valid, blank → null, required, bad option,
  too few/many, too long, extra key, non-string).
- Scratch end-to-end flow (not committed): **21/21**. Create an open form; no answer yet → `null`;
  first answer `201`; change `200` (same id, blank → `null`); bad option/missing required/wrong
  count `400`; a second person `201`; officer list has 2 responses without emails; member list
  `403`; `/api/me/rsvps` marks `answered`; questions and delete locked `409`; closed form `409`
  and still listed with `isOpen: false`; reopen; bad id and broken JSON `400`; two parallel saves
  by one person both `200` and still one row.

## Next up

- **W4D5-FE:** the RSVP form builder (officer) and fill page (member) use these routes and
  `answersSchemaFor`.
- **W5D2-BE (reminders):** unrelated to RSVPs in the plan; reminders go to events, not forms.

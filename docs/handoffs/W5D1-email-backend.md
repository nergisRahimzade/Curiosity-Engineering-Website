# Handoff: W5D1-BE-email Backend: email service, reminders and manual send

**Branch:** `W5D1-BE-email` (from `main` @ `3e4f377`)
**Plan task:** "Set up the email service; write a `sendEmail` helper" (W5D1-BE). Nergis also asked
for the reminder rules in this branch, so it covers most of W5D2-BE ("`POST /api/cron/reminders`:
find events starting in 30 or 5 minutes; record each send in `notification_log` to avoid duplicates").
**Status:** Done, in dry-run mode only. **No real email has been sent yet**: there's no Resend
account. Follow `docs/setup/email.md`, then run the test script. The frontend isn't connected yet (see below).

## Decisions (Nergis, Dec 21, 2026)

1. **Provider:** Resend, called with `fetch` (no new package).
2. **Who gets reminders:** project meetings → that project's people; general meetings → everyone.
   **Conferences and competitions → everyone too**, following architecture ("notifications to
   everyone about a meeting, conference or project"). **Check this.** A project meeting with no
   project attached → nobody.
3. **Moved event → reminded again.** The email opens with a bold red "New time" box and the old
   time crossed out; the subject starts with `NEW TIME:`.
4. **Manual send:** a new `manual` kind. One manual reminder per person per start time, so
   pressing it again only emails the people who were missed.
5. **Officers can see counts** (never names) from `notification_log`.

## What's done

| Route | Who | Request | Reply |
| --- | --- | --- | --- |
| `POST /api/cron/reminders` | The timer only: `Authorization: Bearer <CRON_SECRET>` | no body | `200 { sent, reminders: [{ eventId, kind, sent }], failed }` |
| `POST /api/events/[id]/reminders` | Officers | no body | `200 { sent }` |

**Cron:** `401` without or with a wrong secret (a login cookie doesn't count), `500` if
`CRON_SECRET` is missing. Events starting in 5–30 minutes get the 30-minute reminder, 0–5 minutes
the 5-minute one. A late run still sends; the log stops repeats. One event failing doesn't stop
the others, but a `429` from Resend (quota used up) stops the run.

**Manual:** `400` bad id, `401`, `403`, `404` "Event not found.", `409` event already started,
`502 { error, sent }` when Resend fails (`sent` = how many got it before the failure), `500`
database error. `sent: 0` = everyone already had it.

> **Changed since:** people are now logged after their email is sent, not before. See
> [`fix-remind-after-send.md`](fix-remind-after-send.md).

**Sending exactly once:** each send first **claims** its log rows
(`INSERT … ON CONFLICT DO NOTHING RETURNING`), and only people whose row was new get an email,
so two runs at once can't double-send. If Resend fails, the claims are deleted again so the next
run retries. Each batch carries an `Idempotency-Key` (a hash of the emails), so a retry after a
timeout isn't sent twice by Resend.

**Migration** `20261221120000_notification_log_manual_and_start_time`:
- adds `manual` to `notification_kind`;
- adds `event_starts_at` (filled from the event for any existing rows, then required);
- the key becomes `(event_id, user_id, kind, event_starts_at)`.

**Files:**
- `src/lib/email.js`: `sendEmail`, `sendEmailBatch` (≤100, one email per person), `EmailError`, dry run.
- `src/lib/reminders.js`: `recipientFilter`, `countRecipients`, `findDueReminders`, `sendReminder`, `reminderEmail`.
- `src/app/api/cron/reminders/route.js`, `src/app/api/events/[id]/reminders/route.js`.
- `prisma/schema.prisma` and the migration; `.env.example`; `scripts/send-test-email.mjs`;
  `docs/setup/email.md`; 2 rows in `scripts/check-roles.mjs`.

## Setup

- **Migration:** `npx prisma migrate deploy` (or `migrate dev`), then `npx prisma generate`.
- **New env names:** `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DRY_RUN`. `CRON_SECRET` already existed.
- Resend account and domain: `docs/setup/email.md`.

## Connecting the frontend (not done here: Nergis asked for backend only)

In `src/lib/officer-notifications.js` and the notifications page:
1. **Counts per start time:** add `eventStartsAt: row.startsAt` to the `groupBy` filter (group
   by `eventId`, `eventStartsAt`, `kind`). Otherwise a moved event adds old and new sends together.
2. **Recipients, not every account:** use `countRecipients(event)` from `reminders.js` per event
   instead of `prisma.user.count()`.
3. **Manual send:** `sendJson(\`/api/events/${id}/reminders\`, "POST")`; show `data.sent`; handle
   `502` (some may have gone out; pressing again reaches the rest). Then delete
   `sample-notifications.js` and the "Sending isn't connected yet" notice.
4. Optionally show the `manual` count too.

## Things the next person should know

- **W5D3-BE (timer):** the Azure Function calls `POST /api/cron/reminders` every minute with
  `Authorization: Bearer <CRON_SECRET>`.
- **Quota:** Resend's free plan is 100 emails a day. A club-wide event can use it up; then the
  run logs the `429` and the next runs keep trying.
- **A moved event is re-reminded at its new 30/5-minute marks**, not the moment it moves.
- `EMAIL_DRY_RUN=true` marks reminders as sent without sending: never in production.
- Errors log status codes and Resend's error name only, never email addresses.

## Verification

- `npm run lint`: passes. `npm run build`: passes; both routes listed.
- **Migration** on a throwaway `prisma dev` database, with a pre-existing log row: the row got
  its event's start time; `prisma migrate diff` afterwards: empty (schema and database match).
- `node scripts/check-roles.mjs`: **all 76 rows match**, the 2 new ones included.
- Scratch end-to-end run (not committed), dry-run server plus a second server with email failing:
  **29/29**:
  - **Cron secret:** a missing secret, a wrong secret, and a login cookie without the secret all get `401`.
  - **Parallel runs:** two runs at once send to everyone exactly once.
  - **Recipients:** project meetings go to the project's people only; a project meeting with no project goes to nobody; events 4 hours away aren't due.
  - **Moved event:** everyone gets reminded again, and the log keeps both start times.
  - **Manual send errors:** `401`, `403` (member and lead), `400`, `404`, `409`.
  - **Failing email:** a manual send gets `502` with `sent: 0` and leaves no log rows.
  - **Manual sends:** everyone, then 0, then only the 1 missed person; project people only for a project meeting.
  - **Failing cron:** the claims are given back, and the next good run sends.
- Rendered email: "New time" box only when the time changed; titles, names and places are
  HTML-escaped.
- **Not checked:** real sending through Resend, more than 100 recipients (batches of 100), the
  real `429` path, Azure.

## Next up

- Create the Resend account, then run `scripts/send-test-email.mjs`.
- Connect the notifications page (steps above).
- **W5D3-BE:** the Azure Functions timer.

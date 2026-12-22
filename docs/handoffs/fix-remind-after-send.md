# Handoff: mark people as reminded after the email is sent

**Branch:** `fix/remind-after-send` (from `main` @ `5866e48`)
**Plan task:** none. Nergis's decision (Dec 21, 2026): "having 2 reminders is better than having no reminders at all".
**Status:** Done, in dry-run mode only. No real email has been sent yet.

## What changed

- **`sendReminder` in `src/lib/reminders.js`** now finds the people without a `notification_log` row for this event, kind and
  start time, sends them a batch of up to 100, then logs that batch straight away. Before, it logged everyone first and
  removed the rows if the send failed.
- **It also fixes a bug.** If a database read failed between logging and sending, people were logged as reminded, never got
  the email, and every retry skipped them.
- Both routes answer exactly as before. No migration, package or setting.

## Things the next person should know

- **Two reminders are possible, but rare:** two runs at the same moment, or a log write that fails after a send. Resend drops
  an identical batch for 24 hours, which covers most of these. Dry runs don't show that.
- `sent` still counts emails that went out, so two runs at once can both report the same people.

## Frontend impact

None. `POST /api/events/[id]/reminders` keeps its request, replies and codes, so the notifications page can be connected as
described in [`W5D1-email-backend.md`](W5D1-email-backend.md).

## Verification

- Lint and `npm run build`: pass.
- **20 checks of `sendReminder`** with 150 accounts on a throwaway local database, a fake email sender and failures on purpose
  (not committed: the repo has no test runner). 5 failed on the old code, and all pass now: nobody is logged before their
  email, a failed read or send loses nobody, a failed second batch keeps the first 100, a moved event goes to everyone again,
  and a project meeting reaches only its people.
- **Both routes on the running site** (`next dev`, dry run, 150 accounts): a repeat timer call sent 0. Two calls at the same
  moment both sent all 150, as expected, and the log kept one row per person. An officer's manual send reached 150, then 0;
  a visitor got `401` and a missing event `404`.
- **Not checked:** real sending through Resend, Azure.

## Next up

- Connect `/officer/notifications` to the manual send.

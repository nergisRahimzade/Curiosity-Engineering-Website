# Handoff: W5D2-FE Frontend: connect manual send on the notifications page

**Branch:** `W5D2-FE-connect` (from `main` @ `5d8eca3`)
**Plan task:** "Officer notifications page: upcoming reminders and manual send" (the page itself: [`W5D2-frontend.md`](W5D2-frontend.md))
**Status:** Done, tested in dry-run mode only. **Don't merge before the `notification_log` migration has run on the shared database** (`20261221120000_notification_log_manual_and_start_time`). The page reads a column that migration adds, so without it the page shows an error.

## What's done

- **Send reminder really sends**, through `POST /api/events/[id]/reminders`. The mock (`src/lib/sample-notifications.js`) and the "Sending isn't connected yet" notice are gone.
- **The dialog shows that event's own number of people** (`countRecipients()`), not every account. Project meetings go to that project's people, every other event to everyone.
- **"Sent to N people" counts the current start time only**, so a moved event starts from zero.
- **An event nobody gets reminders for** (a project meeting with no project, or nobody on it) says so and has no send button.

## What the officer reads after sending

| Reply | Message |
|---|---|
| `200`, `sent` above 0 | "Reminder sent to N people." |
| `200`, `sent: 0` | "Everyone already has this reminder, so nobody new was emailed." |
| `401`, `403`, `404`, `409` | Same messages as before |
| `502`, `sent: 0` | "Sending failed, and no emails were confirmed as sent. Send it again in a few minutes." |
| `502`, `sent` above 0 | "Sending failed after N people got the reminder. Send it again in a few minutes to reach the rest." |
| `500`, no reply, or a `502` from the host | "Something went wrong, and some emails may have gone out. Send it again in a few minutes to reach the rest." |

## Things the next person should know

- **Merge `fix/remind-after-send` before this, or together with it.** On today's `main`, people are marked as reminded before their email goes out. A database error in between leaves them marked without an email, and sending again skips them and says everyone already has it.
- **The automatic reminders still need the timer** (W5D3-BE), which isn't merged or deployed. Until then the page still says they go out, and past ones show "Not sent".
- "Sent to N people" is about the two automatic reminders. Manual sends have no count of their own, on purpose.
- With `EMAIL_DRY_RUN=true` the page says "Reminder sent" but no email goes out.

## Frontend impact

- **Coby's files changed (agreed with Coby):** `src/app/officer/notifications/page.js`, `src/components/officer/NotificationsManager.js`, `src/lib/officer-notifications.js`, and `src/lib/sample-notifications.js` (deleted).
- `getOfficerNotifications()` no longer returns `memberCount`. Each event has a `recipientCount` instead. Only this page used it.
- No shared component, API route, package or setting changed.

## Verification

- `eslint` and `npm run build` (with no real settings): pass.
- **44 scripted checks in headless Chromium** on `next dev` with a throwaway local database and dry-run email:
  - Real sends, with the `notification_log` rows checked: everyone, a second send (nobody new), a project meeting (only its two people), and an event moved after being reminded.
  - `404` for real (event deleted while the page was open). `401`, `403`, `409`, `500`, `502` and no reply were faked in the browser.
  - One send at a time, "Sending…" after Esc, focus back on the button, old message gone after leaving the page, no sideways scroll at 375px.
  - A visitor goes to `/login`, a member to `/?officer=required`.
- **Not checked:** real email through Resend, Azure, other browsers, real phones, a screen reader.

## Next up

- Run the migration on the shared database, merge `fix/remind-after-send`, then merge this.
- Merge and deploy the timer (W5D3-BE).

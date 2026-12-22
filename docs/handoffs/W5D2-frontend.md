# Handoff: W5D2-FE Frontend: officer notifications page

**Branch:** `W5D2-FE` (from `W5D1-FE` @ `d0090ca`, so merge W5D1-FE first)
**Plan task:** "Officer notifications page: upcoming reminders and manual send"
**Status:** The page is built, but **manual send is mocked: nobody gets an email**. It isn't finished until it's connected to the backend and tested again.

## What's done

- **`/officer/notifications`** lists every event that hasn't started, soonest first, with its 30-minute and 5-minute reminders in Pacific time.
- Each reminder shows **Scheduled**, **Sent to N people** or **Not sent** (its time passed and nothing was logged).
- **Send reminder** asks first in the shared `Modal`, because an email to the whole club can't be taken back.
- **Officer home** has a Notifications row.
- A notice on the page says sending isn't connected yet.

## What's real and what's mocked

| Part | Now | Real version |
|---|---|---|
| Officer check | Real (`requireOfficer()`) | |
| Events, number of accounts | Real (Prisma, `src/lib/officer-notifications.js`) | |
| "Sent to N people" | Real read of `notification_log`, but nothing writes to that table yet | `POST /api/cron/reminders` (W5D2-BE) and the timer (W5D3-BE) |
| Manual send | **Mocked** in `src/lib/sample-notifications.js` | The `sendEmail` helper (W5D1-BE) and a send route that isn't in the plan's task list yet |

The top comment in `sample-notifications.js` lists the swap steps. Suggested route: `POST /api/events/[id]/reminders`, officers only, no body, answering `200 { sent: <number of people> }`. The page already has messages for `401`, `403`, `404`, `409` (event already started) and any other failure.

## Questions for Nergis

- **Who builds the manual send route?** The page needs one, but no backend task names it.
- **Who gets a reminder?** The page says everyone with an account, because the plan says "to everyone". Should project meetings only email that project's people?
- **How is a manual send recorded?** `notification_log` allows one row per event, person and kind, and the kinds are only 30 and 5 minutes. A `manual` kind would allow one manual send per event and needs a migration.
- The plan lists `notification_log` as "System only". The page shows officers **counts only**, never names. Is that OK?

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build against a throwaway local database (`npx prisma dev`) with sample data. No Azure contacted.
- **Access:** a visitor is sent to `/login`, a member to `/`, an officer sees the page.
- **In headless Chrome:** all three reminder states, an event already running is left out, open the dialog by keyboard, Esc and Cancel, focus returns to the button, mock send, refusal when the event has started, no upcoming events.
- **axe-core:** 0 violations on the page, the open dialog, the phone width and the empty page. At 375px the page doesn't scroll sideways.
- **Not checked:** real sending, 401/403/404 replies to a send, other browsers, real phones, a screen reader.

## Next up

- **W5D3-FE:** design review and phone layouts.
- After the backend above: connect manual send, remove the notice and test again.

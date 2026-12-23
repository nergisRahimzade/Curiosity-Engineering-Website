# Handoff: W5D3-BE Backend: the reminders timer

**Branch:** `W5D3-BE` (from `main` @ `5866e48`)
**Plan task:** "Azure Functions timer that calls the reminders route every minute with a secret header; test it"
**Status:** Done and tested on a computer with Microsoft's own tool. **Not running on Azure yet**: that waits for the
site's first deploy (W6D2). Steps: [`docs/setup/azure-timer.md`](../setup/azure-timer.md).

## What's done

- **`azure-functions/`**: a small, separate Azure app. `src/reminders.mjs` calls `POST /api/cron/reminders` every
  minute with `Authorization: Bearer <CRON_SECRET>`.
- **Any problem marks the run as failed** with a clear reason: site down, no answer in 50 seconds, a redirect, any
  error status, `failed > 0`, or an answer that isn't a reminders result. The next minute's run still happens.
- **The secret is never logged**, and only goes to an `https://` address (or your own computer).
- `eslint.config.mjs` skips `azure-functions/`. The site's build never includes it, because no page imports it.

## Setup

- **Settings (in Azure and in the ignored `local.settings.json`):** `SITE_URL`, `CRON_SECRET`.
- **New package:** `@azure/functions`, only in `azure-functions/package.json`. The site gets no new packages.
- **To run it locally:** Azure Functions Core Tools 4.

## Decisions to check with the team

- **`useMonitor: false`.** Azure can remember missed runs and catch up. We don't need it: the site sends late reminders on
  the next run anyway. It also means no storage emulator is needed locally.
- **Who owns the Azure app and its storage account?** Same question as the rest of W6D1.

## Things the next person should know

- **Keep the database's time zone on UTC**, which is Azure's default. Prisma's PostgreSQL adapter drops the time zone, so
  on a Pacific database every time is 8 hours off and no reminder is due. Found while testing on a local database.
- **Don't test with the shared Azure database.** `EMAIL_DRY_RUN=true` still marks people as reminded.
- **Nergis decided (Dec 21) that people should be marked as reminded after the email is sent**, not before. That is
  PR #60 (`src/lib/reminders.js`). The timer doesn't change. Don't switch the timer on before #60 is merged.

## Frontend impact

None. No page, component, route or API changes.

## Verification

- Lint: passes on every tracked and new file.
- `npm run build`: passes, with every `.env` value blanked; `azure-functions/` isn't in it.
- **Real timer (Core Tools 4.17, Node 22) against the site** in `next dev`, with a throwaway local database and dry-run email:
  it ran by itself every minute. The first run sent the 30-minute reminder for an event 20 minutes away and the
  5-minute one for an event 4 minutes away, 3 people each. The second run found both still due and sent 0. An event 4 hours
  away wasn't due. `notification_log` had 6 rows, one per person and event.
- **Wrong secret:** `401` with the reason on three runs in a row.
- **Stopped site:** clear error, then the next run worked once the site was back.
- **Fake site:** no answer (gave up after 50 seconds), `500`, `failed: 1`, a redirect and an HTML page each failed with
  their own message, and the next run still happened.
- **Settings:** missing, not `https://`, or a secret with a line break: clear error, and the secret wasn't in it.
- **After the review (Dec 22):** an answer without real numbers for `sent` and `failed` now fails instead of being logged,
  and an answer that starts but never finishes is reported as a timeout. The run's message says "events tried", not "due",
  because the site stops early when Resend's limit is reached. Checked by running the timer's code directly
  against the local site (3 people, same results as above) and 13 fake answers. **This version wasn't run with Microsoft's tool.**
- **Not checked:** Azure itself, real emails, cost.

## Next up

- **PR #60:** mark people as reminded after the send (Nergis's decision above).
- **W6D2-BE:** the site's first deploy, then this timer.

# Handoff — Backend 4: Day-before reminders

**Branch:** `backend-4-day-before-reminders` (from `main` @ `4fabae0`)
**Plan task:** "Switch to day-before reminders with Vercel Cron" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

- `prisma/schema.prisma` and `prisma/migrations/20261230120000_notification_kind_day_before/`: adds `day_before` to `NotificationKind`. The old kinds stay, because existing rows use them. The migration only adds an allowed value and touches no data. **It has already been applied to `ce-club-dev`.**
- `src/lib/reminders.js`:
  - `findDueReminders()` returns every event from now until midnight at the end of tomorrow (Pacific), each with kind `day_before`. `endOfTomorrow()` uses Temporal, so the days when the clocks change are right.
  - `recipientFilter()`: a project meeting goes to its project's people. Every other event goes to the people who answered its RSVP form, whatever they answered. No form, or a form with no answers, means nobody.
  - Email: "… is today", "… is tomorrow", or "… is coming up" for a manual send further ahead. That wording is in the subject and the body. The "why you got this" line now says "because you answered the RSVP form".
- `src/app/api/cron/reminders/route.js`: `GET` (what Vercel Cron sends) and `POST` run the same code with the same `CRON_SECRET` check.
- `vercel.json`: `crons` calls `/api/cron/reminders` at `0 16 * * *` (16:00 UTC, the 8 AM hour Pacific in winter and 9 AM in summer).
- `scripts/check-roles.mjs`: new row 80, `GET` without the secret gets 401 for every role (81 rows now).
- `.env.example` and `docs/setup/email.md`: describe the new secret header and the email count.

## API

`GET` or `POST /api/cron/reminders`, header `Authorization: Bearer <CRON_SECRET>`. No body.
→ `200 { sent, reminders: [{ eventId, kind: "day_before", sent }], failed }`; `401` wrong or missing secret; `500` no `CRON_SECRET` set or a database error.

## Decisions to check with the team

- **Manual sends use the new list too** (the plan says so). Events without an RSVP form now show 0 people on `/officer/notifications`, and the Send reminder button is hidden for them.
- A manual send for an event more than a day away says "is coming up" with the date. The plan only names "today" and "tomorrow".

## Things the next person should know

- **Frontend 4 owns the page.** `/officer/notifications` still lists the 30- and 5-minute rows, and its "nobody gets reminders" text still talks about project meetings only. Until Frontend 4 lands, those rows show "Scheduled" or "Not sent" for kinds that are no longer sent. The kind name to use is `day_before`.
- **Production:** Vercel runs the schedule only in production, where `CRON_SECRET` isn't set yet, so each morning's call gets a 500 until Backend 7. Backend 7 removes the schedule if there's no email domain by then.
- An event added after the morning run, for later that same day, isn't reminded automatically. An officer can press Send reminder.
- Someone who answers the RSVP form after the reminder went out gets one the next morning, if the event hasn't started yet.
- `check-roles.mjs` uses the **first** RSVP form it finds. A test event with its own form (dated earlier than the sample one) makes row 69 fail with `400≠409`. Delete test data before running it.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- `npx prisma migrate deploy` on `ce-club-dev`: the new migration applied.
- In dry-run mode, on the local dev server and `ce-club-dev`, I created four temporary events: tomorrow with 2 RSVP answers, tomorrow with a form and no answers, tomorrow with no form, and four days out with 1 answer.
  - `GET` with the secret: sent 2, both for the first event. The other two of tomorrow's events sent 0; the four-day event wasn't included. The dry-run log: `"Reminder: Tomorrow with RSVP (…) is tomorrow, Wed, Dec 30, 2026 at 6:00 PM PST"`.
  - The same `GET` again, then a `POST`: sent 0. Each person gets one reminder.
  - Wrong secret (`GET`) and no secret (`POST`): `401`.
  - Officer manual send: 2 for the event with answers, 0 for the event with no form.
  - All temporary events, forms, answers and log rows were deleted afterwards.
- `node scripts/check-roles.mjs`: all 81 rows match the plan (after the cleanup).
- `endOfTomorrow()` on the clock-change mornings (Mar 13 and Nov 6, 2027): it ends at midnight Pacific both times.

## Next up

Backend 5: publish and archive projects. Frontend 4 shows the day-before reminder on the notifications page.

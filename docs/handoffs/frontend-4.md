# Handoff — Frontend 4: Day-before reminder on the notifications page

**Branch:** `frontend-4-day-before-notifications` (from `main` @ `b9933b2`)
**Plan task:** "Show the day-before reminder on the notifications page (with Backend 4)" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

- `src/lib/officer-notifications.js`: each upcoming event now has one `day_before` reminder (the kind
  name Backend 4 added) instead of the 30- and 5-minute pair. For each event it works out:
  - **When it goes out:** the first daily run that `findDueReminders()` would pick it up in, usually the
    morning before. The run hour is read from `vercel.json` itself, so the page and Vercel can't disagree.
  - **How many people:** `sentCount` (already have it for this start time), `waitingCount` (on the list
    but not reminded yet), and `manualCount` (sent by hand).
  - **State:** `sent` (everyone has it), `scheduled` (a run is left before the event), `missed` (someone
    is waiting, but no run is left before it starts) or `off` (no schedule in `vercel.json`).
  - **Why nobody would be emailed:** `no_form`, `no_answers`, `empty_project` or `no_project`.
- `src/components/officer/NotificationsManager.js`: shows one line per event, e.g. "Day-before reminder,
  Wed, Dec 30, 2026 between 8:00 AM PST and 9:00 AM PST · Scheduled for 2 people". "Between" is used
  because Vercel starts the run at some point within the hour. For an event nobody would be emailed
  about, it says why and links to the fix:

  | Reason | Link |
  | --- | --- |
  | No RSVP form | **Add an RSVP form** → `/officer/rsvp/new?event=<id>` |
  | Form with no answers | **See the RSVP form** → `/officer/rsvp/<formId>` |
  | Project meeting, nobody on the project | **Add people to the project** → `/officer/members` |
  | Project meeting with no project | **Choose its project** → the event's editor |

- `src/app/officer/notifications/page.js`: the "30 minutes and 5 minutes before" sentence is replaced.
  New notes at the top say when this copy of the site doesn't send automatic reminders (anything but
  Vercel production), when emails only go to the log (`EMAIL_DRY_RUN`), and when email isn't set up.
- `src/app/officer/rsvp/new/page.js` and `RsvpFormBuilder.js`: `?event=<id>` starts the builder on that
  event. An id that can't get a form is ignored.
- `src/lib/email.js`: new `emailMode()` returns `"live"`, `"dry_run"` or `"not_set_up"`, never a key.
  `settings()` uses it, so the rule is in one place.
- `src/lib/reminders.js`: removed `countRecipients()`, which only this page used. The page now counts
  through `recipientFilter()`, the same list the cron job and **Send reminder** use.
- `docs/officer-guide.md`: new **Event reminders** section; the **Not ready yet** row describes the notes.

## Setup

Nothing new: no packages, env variables or migrations. `VERCEL_ENV` is set by Vercel itself.

## Decisions to check with the team

- **The setup notes go beyond the plan.** Without them, a preview or a dry run says "Sent to 5 people"
  when nobody got an email, and the guide pointed to a "Sending isn't connected yet" note that no longer existed.
- **The `?event=` link into the RSVP builder goes beyond the plan**, which only asks for a link.
- Files outside the frontend: `email.js` and `reminders.js` (small changes, described above).

## Things the next person should know

- If `vercel.json`'s schedule changes, the page follows it, as long as it stays one run a day on the
  hour (`0 <hour> * * *`, all the free plan allows). Anything else shows "can't tell when".
- Backend 7: if the schedule is removed while email has no domain, every event shows
  "Automatic reminders off" and the top note says only **Send reminder** emails anyone.
- The **Add people to the project** link is most useful once Frontend 3's form is merged.

## Verification

- `npm run lint`, `npm run build`: pass. `node scripts/check-roles.mjs`: every row matches, against a
  local production build (`next start`) on the Supabase dev database.
- Headless Chrome, as the sample officer, with eight temporary events at 9:59 PM Pacific on Dec 29:
  - **Tomorrow, 2 answers:** "Wed, Dec 30 between 8:00 AM PST and 9:00 AM PST · Scheduled for 2 people".
  - **In 4 days:** scheduled for Fri, Jan 1.
  - **A project meeting in 2 days:** scheduled for Wed, Dec 30, 2 people (the project's people).
  - **Starting in 90 minutes:** "Won't be sent" with the note to use **Send reminder**.
  - **No form, no answers, empty project, no project:** each shows its own sentence and link.
  - **Add an RSVP form** opened the builder with that event picked.
  - **After the job ran in dry run (`GET /api/cron/reminders`):** "sent … at 10:08 PM PST · Sent to 1
    person". One more answer added later gave "Scheduled for 1 person · 2 people already have it".
  - **A manual send:** "Also sent by hand to 1 person".
  - Both top notes showed (local copy, dry run). No console errors.
  - All test events, answers and log rows were deleted afterwards.
- Not checked: the "off" state (it needs `vercel.json` changed and a rebuild), phones, Safari.
- The dev server ran out of memory on this laptop (about 0.9 GB of RAM free), so the checks used
  `next build` + `next start`.

## Next up

Frontend 5: real numbers on officer home.

# Handoff: W6D2-FE Frontend: phones and browsers

**Branch:** `W6D2-FE` (from `main` @ `5866e48`)
**Plan task:** "Test on phones and different browsers using the live URL"
**Status:** In progress. Done: everything that works without the live site. **Left: the real device checks below**, which wait for the
first production deploy (W6D1-BE, W6D2-BE). No code changed; bugs are fixed in W6D3-FE.

## Bugs found so far (for W6D3-FE)

| # | Problem | Where | Suggested fix |
| --- | --- | --- | --- |
| 1 | Dropdowns in tables use 14px text from 640px wide. iPhones zoom the page in on fields under 16px, so it can jump when the phone is sideways. | `rowSelectClass` in `FormField.js`: members, attendance, task status | Use 16px text at every width |
| 2 | Pressing "Add ..." or a record a second time calls `checkVisibility()`, which Safari only has since 17.4. Next.js 16 supports Safari 16.4 and up. | `JumpLink.js` | Use `getClientRects().length > 0` |
| 3 | Small: long emails break in odd places, such as "example.co / m". | `/officer/members` on phones | Give the email the full row width |
| 4 | Small: the footer still shows "Join" and "Log in" when you're logged in. | Every page | Decided: see "Answers from Nergis" |

1 and 2 come from reading the code and measuring sizes. Confirm them on a real iPhone.

## Checked without the live site

Production build of `main`, a throwaway local database, and Chromium pretending to be each device. **This isn't Safari or a real phone.**

- **Sizes:** iPhone SE, iPhone 15 (upright and sideways), Pixel 7 and iPad Mini. About 30 page and role combinations on each: no sideways
  scrolling, no cut-off text, no page errors, and every tap target is at least 24px.
- **By touch, on iPhone 15 and Pixel 7 sizes:** register, log in, log out, send an RSVP, change month and filter the calendar, add an
  event, mark attendance.
- **Time zone:** a phone set to New York still shows Pacific times.
- The `401` for `/api/auth/me` in a visitor's console is normal. It means "not logged in".

## Answers from Nergis (Dec 2026)

- **Live site:** probably between Jan 3 and 10, 2027. It depends on the club's funding, which is still being discussed.
- **Test records** on the live site are fine.
- **Reminder emails** aren't finished yet. They will be tested with the team's own addresses.
- **When you're logged in,** "Join" and "Log in" become "Profile", with a dropdown that includes signing out. Not built yet.
- **The darker field borders** from W5D5-FE are approved.

## Checklist for the live site

Fill in the live URL and one column per device. Write ✅, or ❌ and a line under "Problems found".
**Use test accounts and test records only, and delete or archive the records afterwards.** Nergis is looking into a test account with officer access.
**Only test "Send reminder" with the team's own email addresses.** Check who will get it before pressing it.

**Live URL:** _not deployed yet (Backend 7)._ Until then, use Preview: https://curiosity-engineering-website-test.vercel.app
(it uses the team's shared dev database).

Frontend 8 filled in the Firefox and Chrome columns on Dec 30, 2026. **P** = on Preview. **L** = on a private local copy of `main`
@ `9619698`. Repeat the main ones on the live URL. Empty = not checked yet. See `frontend-8.md`.

| Check | iPhone Safari | Android Chrome | Mac Safari | Firefox | Edge or Chrome |
| --- | --- | --- | --- | --- | --- |
| Device and browser version |  |  |  | 162 on Linux | Chromium 159 on Linux |
| **Everyone** |  |  |  |  |  |
| Home, Projects, Activities and Calendar load, with photos |  |  |  | ✅ P | ✅ P |
| Menu opens, closes, and its links work (phones) |  |  |  | ✅ L | ✅ L |
| Nothing scrolls sideways, upright or sideways |  |  |  | ✅ L | ✅ L |
| Calendar: change month, filter, times say PST or PDT |  |  |  | ✅ L | ✅ L |
| **Member** |  |  |  |  |  |
| Register, log out, log in again |  |  |  | ✅ L | ✅ L |
| Still logged in after closing and reopening the browser |  |  |  |  |  |
| Wrong password shows a clear message |  |  |  | ✅ L | ✅ L |
| Tapping a field doesn't zoom the page in (iPhone, bug 1) |  | n/a | n/a | n/a | n/a |
| Send an RSVP, then change it |  |  |  | ✅ L | ✅ L |
| Change a task's status |  |  |  | ✅ L | ✅ L |
| Opening `/officer` explains that you need officer access |  |  |  | ✅ L | ✅ L |
| **Officer** |  |  |  |  |  |
| Add an event with the date and time picker |  |  |  | ✅ L | ✅ L |
| Tap the same saved record twice: jumps to the form (bug 2) |  |  |  | ✅ L | ✅ L |
| Upload a photo from the phone's gallery (iPhone: try a HEIC one) |  |  | n/a | n/a | n/a |
| Mark attendance and add a note |  |  |  | ✅ L | ✅ L |
| Log an expense with a receipt |  |  |  |  |  |
| Dialogs open and close, for example deleting a test task |  |  |  | ✅ L | ✅ L |
| **Accessibility** |  |  |  |  |  |
| Text at 200% is still readable |  |  |  | ✅ L | ✅ L |
| VoiceOver (iPhone, Mac): menu, log in, RSVP |  | n/a |  | n/a | n/a |

### Problems found

| Device and browser | Page | What happened | What should happen | Screenshot |
| --- | --- | --- | --- | --- |
| Safari's engine (WebKitGTK), not a real Safari yet | Every form with a date or time | The date sits against the top edge of the box | Centred, like the other fields | Fix in `frontend-8.md` |

## Next up

- **When the site is live:** fill in the checklist, then change the status to Done.
- **W6D3-FE:** fix the bugs found here.

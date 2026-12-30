# Handoff — Frontend 8: Real phones and browsers

**Branch:** `frontend-8-phones-and-browsers` (from `main` @ `9619698`)
**Plan task:** "Test on real phones and browsers (after Backend 7)" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress. Desktop Firefox and Chrome are mostly done. **Left: iPhone, Android and Mac Safari,** and everything on the live
URL, which waits for Backend 7 (`production` is still at Backend 3). Only docs changed.

## Bugs found (for Frontend 9)

| # | Problem | Where | Fix |
| --- | --- | --- | --- |
| 1 | Small: in Safari's engine, the text in date and time boxes sits against the top edge | Every date field: events, activities, projects, tasks, expenses | `block` in `FormField.js` turns off the browser's own centring. `display: flex; align-items: center` on date inputs fixed it in WebKit. Confirm on a real Safari |

## What was checked

The checklist is in `W6D2-frontend.md`. The same script ran in three browsers:

| Browser | What it stands for |
| --- | --- |
| Firefox 162 (Linux) | Real desktop Firefox. Phone sizes are only a small window |
| Chromium 159 (Linux) | Chrome and Edge. Phone sizes are emulated, not an Android phone |
| WebKitGTK 2.52 (Linux) | Safari's engine, **not Safari itself.** Its narrowest window was 447px, not 375px |

- **27 page and role pairs at 3 sizes in each browser** (phone, phone held sideways, computer): no error screens, script errors,
  broken images or sideways scrolling. Text fields and dropdowns are all 16px or more, so iPhones shouldn't zoom in.
- **19 tasks in each browser,** as visitor, member and officer: opening animation, menu, theme, calendar, register, log in and out, RSVP,
  task status, events, attendance, notes, expenses, dialogs and 200% text. All pass.
- **Preview, 6 public pages in each browser:** all load, photos included.
- The login cookie lasts 24 hours, so closing the browser shouldn't log you out. Not tried on a phone.

**Not checked:** any real phone, Safari itself, VoiceOver or NVDA, photo and receipt uploads (they need Supabase Storage; Frontend 6
did them on Preview in one browser), the browsers' own date pickers (dates were typed or filled in), and logged-in pages on Preview.

## Next up

- Fill in the three empty device columns, on Preview now or the live URL after Backend 7.
- **Frontend 9:** fix bug 1 and anything the real devices show.

# Handoff: W6D1-FE Frontend: keyboard-only test and accessibility fixes

**Branch:** `claude/project-thread-ujqqkv` (from `main` @ `5866e48`)
**Plan task:** "Fix accessibility issues; keyboard-only test of every page"
**Status:** Done. No API, database, login or permission changes, and no new packages.

## What was wrong and what changed

- **Deleting an RSVP form froze the page.** The confirm dialog stayed open on the hidden old page, so no key or click worked
  until a reload. `Modal` now closes its dialog whenever you leave the page.
- **After following a link inside a page, the next Tab landed in the footer** and skipped the whole new page. Focus now goes to
  the new page's `<main>`. Navbar and footer links stay on screen, so they keep focus. The Back button works the same way.
- **RSVP builder, on a saved form:** focus didn't go to a question with an error, or follow a moved question. It does now.
- **RSVP builder:** pressing Enter on "Members must answer this question" saved the form but lost focus. It stays now.
- **Phone menu:** choosing a link lost focus. It goes back to the Menu button.
- **Calendar:** "Show all types" lost focus. It goes to the event type filter.
- **"Try again" on error pages** lost focus. It goes to `<main>`.
- **Removing your own officer role** lost focus. It goes to `<main>`.

## Things the next person should know

- **If a button makes itself disappear, move focus yourself.** `focusMainIfLost()` in `src/lib/focus.js` is the fallback.
  Changing to another page is already handled by `RouteFocus` in `layout.js`.
- **Don't use a generated key in HTML attributes.** The server and the browser count separately, so they don't match.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chrome with a throwaway local database (`npx prisma dev`). No Azure contacted.
- **Tab through 40 page and role combinations** (visitor, member, lead, officer) at 1280 and 375px: every control is reached, in page
  order, with a visible focus ring and nothing covering it. axe-core on the same pages: 0 violations.
- Each problem above was reproduced first, then checked again after the fix. Also checked: skip link, log in and out, calendar grid
  links, dialogs (Tab stays inside, Esc returns focus).
- **Not checked:** a real screen reader (W5D5 suggests one VoiceOver try), Safari or Firefox, real phones, photo and receipt uploads
  (they need Azure storage).

## Next up

- **W6D2-FE:** test on phones and different browsers using the live URL.

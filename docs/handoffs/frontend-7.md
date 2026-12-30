# Handoff — Frontend 7: Preview bugs and accessibility recheck

**Branch:** `frontend-7-accessibility-recheck` (from `main` @ `1e7f896`)
**Plan task:** "Fix the listed bugs, starting with anything that blocks a task. Recheck keyboard use and axe on every page
changed by this plan." (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done. Frontend 6 listed no preview bugs, so this is the recheck and what it found. No API, database, login or
permission changes, and no new packages.

## What was wrong and what changed

| Problem | Where | Fix |
| --- | --- | --- |
| The banner's sentence was too hard to read on the map lines in light mode (4.3:1, needs 4.5:1) | Home | The lines are a little fainter in light mode (`globals.css`). Dark mode is unchanged |
| "No photo yet" was too hard to read (4.0:1 dark, 3.5:1 light) | Photo upload in the project and activity editors | The box uses `raised` instead of `line`. Same change on `/activities` ("Photo unavailable") and `/styleguide` |
| An officer's bio covers the next officer's name, and Esc didn't hide it | Home, on a computer | New `src/components/home/OfficerItem.js`: Esc hides it, pointing at or reaching the photo shows it again |

## Decisions to check with the team

- **Home's title never stops moving.** WCAG 2.2.2 asks for a way to pause movement that lasts over 5 seconds. It already
  stays still for people who ask their device for less motion. Coby decides whether to add a pause button.

## Things the next person should know

- Don't put `text-muted` on `bg-line`: it fails contrast in both themes. `bg-raised` is fine. Also in `docs/style-guide.md`.
- `OfficerList.js` is still a server component, so it can await the officer profiles once the backend has them.
- Tab stops four times inside a date field (month, day, year, calendar icon). The icon shows the browser's own focus ring.

## Verification

- `npm run lint`, `npm run build`: pass. `scripts/check-roles.mjs`: every row matches.
- Production build in headless Chrome, on a throwaway local PostgreSQL with the sample data:
  - **axe-core on 35 page and role pairs,** at 1280 and 375px, in dark and light: 0 violations after the fixes.
  - **Tab through the same pages:** every control is reached in page order, with a visible focus ring and nothing covering it.
  - **By keyboard only:** publish, unpublish, archive, bring back, add someone to a project, send a reminder (dry run, no
    email), photo and receipt uploads that fail and succeed (faked replies), skipping the opening animation, officer bios.
    Focus always lands somewhere sensible, and axe finds nothing with the dialogs and error messages open.
- **Not checked:** the Vercel preview of this branch, a real screen reader, Safari, Firefox and real phones (Frontend 8).

## Next up

Frontend 8: real phones and browsers, after Backend 7 (production deploy).

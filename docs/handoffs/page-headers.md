# Handoff: shorter title, and Home's style on the other pages

**Branch:** `feature/page-headers` (from `main` @ `89a9014`)
**Plan task:** None. Coby asked for it on 2026-12-31 and approved a demo first, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review. No API, database, login or permission changes, and no new packages.

## What changed

- **Title:** "Curiosity Engineering" instead of "Curiosity Engineering Website", in Home's banner and the opening animation.
  It's one line on a computer and two on a phone. The opening takes as long as before.
- **Projects, Activities, Calendar, Join, Log in:** a centred banner with the page's name in the drawn letters, one sentence,
  map lines and the dashed line (`PageBanner`, `PageTitle`).
- **Projects:** the same picture cards as Home. The status is now the first word of the details, not a badge.
- **Activities:** still a list, with the picture on the left. Without a photo there's a line drawing.
- **One project:** the same banner, with its name in light letters.
- **Dashboard, officer, RSVP, project editing, error and "not found" pages:** light headings only. Nothing else moved.

## For the backend

Nothing. Every page reads the same data as before.

## Things the next person should know

- `light-heading` and `light-heading-small` in `globals.css` are the one place to change those headings.
- `DrawnCanvas` draws and moves both kinds of title. Home's letters are in `glyphs.json`; the whole alphabet for the other
  pages is in `alphabet.json`, which Home doesn't download.
- A drawn title can only hold A to Z and spaces. Use `plain` for anything else.
- To change the words of Home's title, also update the two `aspect-ratio` numbers for `.banner-title` in `globals.css`,
  `title-line.svg` and `title-stack.svg` (the flat title shown before the drawing is ready), and `strokes.js` for new letters.
- The page titles never stop moving, like Home's (Coby's decision for Home on 2026-12-29 and 30). They stay still for people who
  ask their device for less motion, but there's no pause button (WCAG 2.2.2).

## Verification

- `npm run lint` and `npm run build`: pass. `scripts/check-roles.mjs`: 88 of 88.
- Production build in headless Chrome with a throwaway local database and the sample data. 26 pages as visitor, member and
  officer, at 1280 and 375px in dark mode and 1280 and 320px in light mode: no axe problems, no sideways scrolling, no page
  errors, one `h1` each.
- The opening plays and ends, titles move, and they stay still with reduced motion. Also with a photo, without JavaScript, and
  with the database down.
- **Not checked:** Safari, Firefox, real phones, or the Vercel Preview.

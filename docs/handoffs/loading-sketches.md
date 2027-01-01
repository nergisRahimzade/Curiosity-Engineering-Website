# Handoff: loading sketches

**Branch:** `feature/loading-sketches` (from `main` @ `2845239`)
**Plan task:** None. Coby asked for it on 2026-12-31 and approved a demo first, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review. No API, database, login or permission changes, and no new packages.

## What changed

- When loading takes more than 0.4 seconds, one of three small drawings loops until it's done: a rocket landing, an Iron Man
  mask turning, or a prosthetic hand being tinkered on. It's picked at random, never the same one twice in a row.
  Quick pages show nothing.
- **Between pages** (`PageLoading.js`, in the layout): the page fades into an empty sheet with the sketch. The navbar stays usable.
- **Inside a page that waits for data** (`LoadingState.js`): the sketch replaces the grey blocks on Projects, Activities,
  Calendar, a project, the dashboard, RSVP, project editing and the officer pages.
- Home keeps its grey cards: it has three lists, and three sketches at once would be too much.

## For the backend

Nothing. Every page reads the same data as before.

## Things the next person should know

- For a new page: `<Suspense fallback={<LoadingState label="Loading tasks…" />}>`. `rows` is gone.
- The drawings are in `src/lib/loading/`, one file each. They're flat line drawings on a canvas, 12 poses a second. Coby
  doesn't want 3D models here. To add one, write its file and add it to `SKETCHES` and `STILL` in `sketches.js`.
- `src/instrumentation-client.js` is a Next.js file name. It reports when a page change starts; a changed path or query
  means it arrived. Changes within one page (`#links`, filters) never show the sheet.
- The 0.4 seconds is in two places: `WAIT` in `page-change.js` and `.loading-sketch` in `globals.css`.
- If our JavaScript hasn't arrived yet on a first visit, the label ("Loading activities…") shows as text instead.
- People who ask their device for less motion get one still drawing. Screen readers hear the label.

## Verification

- `npm run lint` and `npm run build`: pass. `scripts/check-roles.mjs`: every role got what the plan allows.
- Production build in headless Chrome with a throwaway local database and the sample data: quick pages show no sketch, a slow
  network shows the sheet, a slow database shows the sketch inside the page, going somewhere else while waiting, the Back
  button, filters, reduced motion, no JavaScript, 390px in light mode. No axe problems on the loading sheet or `/styleguide`.
- **Not checked:** Safari, Firefox, real phones, or the Vercel Preview.

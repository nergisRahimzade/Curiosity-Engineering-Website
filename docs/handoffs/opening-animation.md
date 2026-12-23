# Handoff: Opening animation on the Home page

**Branch:** `feature/opening-animation` (from `main` @ `3a90c76`)
**Plan task:** None. Coby asked for it on 2026-12-23, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review.
No API, database, login or permission changes, and no new packages.

## What changed

- The first time you open Home, "Curiosity Engineering Website" is built from the bottom up out of blueprint lines, turns solid,
  then shrinks into the navbar's top left corner and fades into the wordmark. About 2.2 seconds in all.
- The Home page itself is the same as before.

## Things the next person should know

- **When it plays:** once per visit (per browser tab), only when Home is the page that loads. Any click or key press skips it.
  It never plays for people who ask their device for less motion, or without JavaScript.
- **To see it again:** open the site in a new tab, or run `sessionStorage.clear()` in the browser console and reload.
- **`src/components/OpeningAnimation.js`** decides when it plays and moves the title. Speeds are `HOLD` and `FLIGHT` at the top.
- **`src/lib/opening/`** draws it on a canvas: `title.js` (timing, colours, layout), `strokes.js` (how lines run through each
  letter), `gears.js`, `pen.js` (the hand-drawn look) and `glyphs.json` (letter shapes).
- **`data-wordmark`** on the navbar link tells the animation where to land. Keep it if you change the navbar.
- **Changing the words** needs new letter shapes in `glyphs.json` and new strokes in `strokes.js`.
- **To remove it:** delete `<OpeningAnimation />` and its import from `src/app/(public)/page.js`.
- The letters are outlines of Big Shoulders Display Black, which is free to use (SIL Open Font License).
- The small inline script in `OpeningAnimation.js` covers the page before it's painted. If the site ever gets a
  Content-Security-Policy, that script needs a nonce.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chrome with a throwaway local database, at 1280px and at 390px (2x screen): each stage looked at,
  no sideways scrolling.
- Plays once, not on reload or when coming back to Home; skipped by a key, a click and reduced motion; the page still appears
  when the site's JavaScript is blocked (after 4 seconds) or turned off.
- **Not checked:** real phones, Safari or Firefox.

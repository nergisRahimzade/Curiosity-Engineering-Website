# Handoff: Opening animation on the Home page

**Branch:** `feature/opening-animation` (from `main` @ `3a90c76`)
**Plan task:** None. Coby asked for it on 2026-12-23, so it's beyond `docs/plan/tasks.md`.
**Status:** Merged (PR 64). The title has since moved from the navbar to a banner on Home: read
[`title-banner-dark-mode.md`](title-banner-dark-mode.md) for how it works now. The navbar parts below are out of date.
No API, database, login or permission changes, and no new packages.

## What changed

- The first time you open Home, "Curiosity Engineering Website" is built from the bottom up out of blueprint lines, turns solid,
  then shrinks into the navbar's top left corner. About 2.2 seconds in all.
- **The navbar title** on every page is now that same drawing with its two gears, instead of the plain text "Curiosity
  Engineering". The navbar is 80px tall instead of 64px so it can be read.
- The Home page itself is the same as before.

## Things the next person should know

- **When it plays:** once per visit (per browser tab), only when Home is the page that loads. Any click or key press skips it.
  It never plays for people who ask their device for less motion, or without JavaScript.
- **To see it again:** open the site in a new tab, or run `sessionStorage.clear()` in the browser console and reload.
- **`src/components/OpeningAnimation.js`** decides when it plays and moves the title. Speeds are `HOLD` and `FLIGHT` at the top.
- **`src/lib/opening/`** draws it on a canvas: `title.js` (timing, colours, layout), `strokes.js` (how lines run through each
  letter), `gears.js`, `pen.js` (the hand-drawn look) and `glyphs.json` (letter shapes).
- **`src/components/SiteTitle.js`** is the navbar title. It shows 8 drawings from `title-frames.webp` in turn (94 KB, 142 x 128
  pixels each). It moves for 5 seconds after a page load and while you point at it, then rests. The opening lands on it, using
  the `LETTERS_` numbers in that file.
- **If you change the look in `src/lib/opening/`,** the navbar picture doesn't update by itself: save 8 new drawings of the
  finished title (`drawTitle()` at times from 2 seconds on, 1/8 second apart) side by side as `title-frames.webp`.
- `site.shortName` in `src/lib/site.js` isn't used any more. It's left there in case the text title comes back.
- **Changing the words** needs new letter shapes in `glyphs.json`, new strokes in `strokes.js` and a new navbar picture.
- **To remove the opening** but keep the navbar title: delete `<OpeningAnimation />` and its import from `src/app/(public)/page.js`.
- The letters are outlines of Big Shoulders Display Black, which is free to use (SIL Open Font License).
- The small inline script in `OpeningAnimation.js` covers the page before it's painted. If the site ever gets a
  Content-Security-Policy, that script needs a nonce.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chrome with a throwaway local database, at 1280px and at 390px (2x screen): each stage looked at,
  no sideways scrolling.
- Plays once, not on reload or when coming back to Home; skipped by a key, a click and reduced motion; the page still appears
  when the site's JavaScript is blocked (after 4 seconds) or turned off.
- The navbar title: at 320, 390, 900 and 1280px, still for reduced motion, and at rest again after 5 seconds.
- **Not checked:** real phones, Safari or Firefox.

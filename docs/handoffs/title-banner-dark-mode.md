# Handoff: Title banner, hand-drawn navbar links, dark and light mode

**Branch:** `feature/title-banner` (from `main` @ `c5009a7`)
**Plan task:** None. Coby asked for it on 2026-12-23, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review. The palette is "Night workshop", which Coby likes (2026-12-23).
No API, database, login or permission changes, and no new packages.

## What changed

- **Banner on Home,** laid out like apple.com/store: a tinted band with the drawn title on the left, and the pitch and buttons on
  the right. The opening animation now lands there, and the page is revealed from the top down. About 2.4 seconds in all.
- **The navbar** is back to 64px. The title is gone from it; a small gear leads Home. Its links look drawn, like the title.
- **Dark mode is the default,** with a light mode button in the navbar. The browser remembers the choice.

## Things the next person should know

- **To change the palette:** edit the hex colours at the top of `src/app/globals.css`; the comment there says what each is for.
  Borders, the band and the drawn title are mixed from them. Copper (`spark`) is for small highlights only. Keep them as `#rrggbb`, and check that text stays at 4.5:1 or more.
- **Use the colour tokens** (`bg-background`, `text-muted`, ...), never fixed colours like `bg-white`, or dark mode breaks.
- `src/lib/theme.js` stores the choice; `src/components/ThemeToggle.js` is the button; a small script in `layout.js` applies the
  choice before the first paint, so there's no flash.
- `src/components/BannerTitle.js` draws the title on a canvas. It moves for 5 seconds and while you point at it, then rests.
  Until it's drawn, `title-mask.webp` shows a flat version.
- `src/lib/opening/placement.js` has the numbers and timing the opening and the banner share.
- The navbar links use the `drawn` class in `globals.css`: the Big Shoulders font plus a filter in `DrawnEdges.js`. That's a
  second font, which the "one font" rule in the style guide didn't allow for.
- If the site ever gets a Content-Security-Policy, the inline scripts in `layout.js` and `OpeningAnimation.js` need a nonce.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chrome with a throwaway local database: Home at 1280 and 390px in both modes, the phone menu, and
  Projects, Calendar and Log in. No sideways scrolling. Light mode is kept after a reload.
- The opening plays once, not on reload or when coming back; skipped by a key, a click and reduced motion; the page still appears
  with JavaScript blocked or off.
- Contrast, worked out from the colours: text and links 5:1 or more on the page and on cards, badges 4.8:1 or more, main button 6.1:1
  or more, field borders 3.3:1 or more.
- **Not checked:** pages behind the login in dark mode, real phones, Safari or Firefox.

# Handoff: Drawings next to "Featured projects"

**Branch:** `feature/project-sketches` (from `main` @ `2cc0dd8`)
**Plan task:** None. Coby asked for it on 2026-12-23, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review.
No API, database, login or permission changes, and no new packages.

## What changed

- Four small drawings sit next to "Featured projects" on Home: a rocket, a mechanical hand, an LED and a motherboard. They pop up
  one after another when the section comes into view, and the LED flickers on.

## Things the next person should know

- **`src/components/ProjectSketches.js`** holds the drawings as plain SVG outlines, traced from Coby's own sketch. Colours come from
  the palette in `globals.css`, plus `--led` for the green light.
- The pop-up movement is in the `sketch-pop` rules in `globals.css`. It waits until the opening animation is over.
- They're decoration, so screen readers skip them. With reduced motion, or without JavaScript, they're there without moving.
- **If a colour or CSS rule seems to be missing after a build,** delete the `.next` folder and build again. That happened once here:
  the build had reused an old copy of `globals.css`.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chrome with a throwaway local database, at 1280 and 390px, in dark and light mode: no sideways
  scrolling, they pop up after the opening on a tall screen and on scrolling on a phone, and they show without JavaScript.
- **Not checked:** real phones, Safari or Firefox.

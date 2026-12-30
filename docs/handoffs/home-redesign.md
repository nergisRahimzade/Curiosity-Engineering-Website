# Handoff: Home redesign

**Branch:** `feature/home-redesign` (from `main` @ `aa9cd94`)
**Plan task:** None. Coby asked for it on 2026-12-29, so it's beyond `docs/plan/tasks.md`.
**Status:** Done, waiting for review. No API, database, login or permission changes, and no new packages.

**Styling another page?** Read `docs/style-guide.md` first: rules, tokens, spacing and the parts to reuse.
For an AI assistant: *"Restyle <page> following docs/style-guide.md. Home is the reference. Reuse SectionHeading,
PictureCard and LineDrawing, use colour tokens only, and don't change what the page does."*

## What changed

- **Banner:** one-line title (three lines on a phone), one sentence, social logos, faint map lines and a dashed line below.
  The See projects and Join buttons are gone; both are in the navbar.
- **Sections:** Featured projects, Recent activities (new), Next events, Meet the officers (new). The first three share one card.
- **Opening animation:** its words now fly to their places in the new title while the gears shrink away.
- **Shared parts:** `SectionHeading`, `PictureCard`, `LineDrawing`, the `heading` colour and `docs/style-guide.md`.

## Still placeholders

- **Social links:** fill in `socials` in `src/lib/site.js`. Until then the logos show but aren't links.
- **Officers:** made up, in `src/lib/officers.js`. They need the backend work below.

## For the backend (copy and paste to your AI)

> Home's "Meet the officers" shows made-up people from `src/lib/officers.js`. Please add officer profiles: `position` (text),
> `photo` (image, stored and served like activity photos), `bio` (up to about 200 characters) and `order` (number), linked to the
> user, with a way for officers to edit them. Then replace the array with a read that returns, in order,
> `{ id, name, position, photo, bio }`, where `photo` is a URL or `null`. It's public, so return only these fields, never
> emails. `src/components/home/OfficerList.js` then works with no design changes; it only has to await the read.

## Things the next person should know

- Home's own parts are in `src/components/home/`. `src/lib/opening/banner.js` decides where each title word goes, and both the
  title and the opening animation use it. The two `aspect-ratio` numbers for `.banner-title` in `globals.css` must match it.
- `title-line.svg` and `title-stack.svg` are the flat title shown before the canvas is ready or without JavaScript.
- Cards without a photo get a neutral line drawing. Events have no photos, so theirs shows the type of event.
- Event cards use a full page load on purpose (`reload`), so the calendar opens on the right month.
- In a row of officers, the third bio opens to the left so it doesn't leave the page.

## Decision to check with the team

The title never stops moving, as Coby wants. Accessibility rules (WCAG 2.2.2) ask for a way to pause movement that lasts over
5 seconds. It already stays still for people who ask their device for less motion; a pause button would cover everyone else.

## Verification

- `npm run lint` and `npm run build`: pass. `scripts/check-roles.mjs`: 88 of 88.
- Production build in headless Chrome with a throwaway local database and the sample data: Home at 1280 and 390px, dark and light,
  no page errors and no sideways scrolling from 320 to 1280px. The opening animation lands on the title on both sizes.
- The title keeps moving, rests off screen and stays still with reduced motion. The bio opens with a mouse and with the keyboard.
- A card with a photo, no projects/activities/events, the database being down, and a member sent back from `/officer`.
- **Not checked:** real phones, Safari or Firefox, or the Vercel Preview.

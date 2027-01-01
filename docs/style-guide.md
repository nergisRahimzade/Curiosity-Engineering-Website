# Style guide

How every page of the site should look. **Home is the reference.** Coby decided the look on 2026-12-29; the
page-by-page table at the end holds suggestions. The shared parts are on `/styleguide`.

In one line: an engineer's sketchbook, dark, quiet and hand-drawn, with a lot of empty space.

## Rules that matter most

1. **When in doubt, leave it out.** If a section works without a line, icon, quote or effect, remove it.
2. **One decoration per section,** usually a small drawing next to the heading.
3. **One backdrop per page, in the banner only.** Sections sit on the plain background.
4. **Blue for the brand and links, cream for headings.** Copper is for the one main button on a page.
5. **Show information, don't hide it.** Nothing important appears only on hover. Officer bios are the one exception,
   and phones always show them.
6. **Separate with space, not lines.** The dashed line under the banner is the only divider above the footer.

## Colour

Use the token, never a hex code in a component, so dark (the default) and light both work. Tokens are in `src/app/globals.css`.

| Token | Dark | Light | Use it for |
| --- | --- | --- | --- |
| `background` | `#121212` | `#f4f1eb` | The page |
| `raised` | `#1d1b19` | `#e8e2d8` | Cards, photo circles |
| `heading` | `#ffeedb` | `#94501f` | Section headings, the banner's sentence |
| `accent` | `#7fa3c0` | `#3b627f` | Title, navbar, links, logos, dashed line, focus outline |
| `foreground` | `#e6e1d8` | `#1f1c19` | Main text, card titles, borders on hover |
| `muted` | `#9c958a` | `#635c52` | Small details, line drawings |
| `spark` | `#cf8a55` | `#94501f` | The one main button, touches in drawings |
| `line` | from `wood` | from `wood` | Card borders. Not behind text: `muted` text on it is too hard to read |

Cream can't be read on the light background, so light mode uses copper. Keep text at 4.5:1 contrast or more.

## Lettering

Two typefaces: Big Shoulders (`drawn` class) for the navbar, Geist for everything else. Don't add a third.

| Text | Style |
| --- | --- |
| Title of a main page | `PageTitle`: the drawn letters, 56px tall, or smaller to fit a phone |
| Section heading, or the name of a quiet page | `light-heading`: Geist 300, 28 to 36px, sentence case, no effects |
| Heading of a part of a page | `light-heading-small`: the same at 24px |
| Sentence under a title | Geist 300, 19px, at most 30rem wide, `text-heading` |
| Card title / details | Geist 600 at 15px / 400 at 13px, `text-muted` |
| Body | Geist 400, 16px |

The big hatched title is Home's. Projects, Activities, Calendar, Join and Log in use the same letters, smaller. Names that
people type in, such as a project's, use `light-heading`: they can be long or hold letters the drawn title doesn't have.

## Layout

| Where | From 640px | Phone |
| --- | --- | --- |
| Content width | 64rem at most, centered (`Container`) | Full width, 1.5rem margins |
| Between two sections | 12rem (`sm:py-24`) | 7rem (`py-14`) |
| Heading to content | 2rem | 2rem |
| Cards | 3 in a row, 1.5rem apart | 1 in a row, 1.5rem apart |

The banner is centered; headings and cards line up on the left. Avoid a title on the left with a tagline and buttons on the right.

## Parts to reuse

| Part | File | Notes |
| --- | --- | --- |
| Top of a main page | `src/components/PageBanner.js` | Title, one sentence, map lines and the dashed line. `plain` for a name people type in |
| Section heading | `src/components/SectionHeading.js` | One optional drawing to its right, 4rem tall |
| Card, row of cards, loading state | `src/components/PictureCard.js` | 16:10 picture, small footer, date first. The whole card is one link |
| Loading sketch | `src/components/LoadingState.js` | For a part of a page that waits for data. `PageLoading.js` covers the wait between pages |
| Picture when there's no photo | `src/components/LineDrawing.js` | Plain on purpose: it doesn't pretend to show the real thing |
| Drawings beside headings | `src/components/home/HeadingSketch.js` | Traced from Coby's sketches. Stay true to them |

## Motion

- The drawn titles move all the time. Heading drawings pop in once, then stay still.
- Hover changes a border or text colour in about 0.2 seconds. Nothing is tied to scrolling.
- While something loads for more than 0.4 seconds, one of Coby's three small sketches loops (rocket, mask or hand, at
  random). Use `<LoadingState>` for it, not grey blocks or a spinner. Home keeps its grey cards, because it has three lists.
- Everything stays still for people who ask their device for less motion.

## Other pages

Coby approved these on 2026-12-31. They're quieter than Home, so people get to what they came for.

| Page | Treatment |
| --- | --- |
| Projects | `PageBanner`, then picture cards |
| Activities | `PageBanner`, then a list with the picture on the left: the full text has no page of its own |
| One project | `PageBanner` with `plain`, then its photo and plain text |
| Calendar | `PageBanner`. The calendar keeps its layout, with thin lines |
| Join, Log in | `PageBanner`, then the form with one copper button |
| Dashboard, officer pages, errors | `light-heading` only. Tables and forms stay plain |

## Before a page is done

- [ ] One backdrop at most, in the banner; one drawing at most per section
- [ ] Colours come from tokens, and light mode looks right
- [ ] 12rem between sections on a computer, 7rem on a phone
- [ ] One copper button at most
- [ ] Keyboard focus is visible, and links and buttons are at least 44px tall on a phone

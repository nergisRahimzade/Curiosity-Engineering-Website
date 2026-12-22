# Handoff: W5D3-FE Frontend: design review and phone layouts

**Branch:** `W5D3-FE` (from `main` @ `1b5cb9c`)
**Plan task:** "Design review: consistency across all pages; phone layouts"
**Status:** Done. Styling and layout only: no API, database or permission changes, and no new packages.

## What was wrong and what changed

**Phone layouts**

- **Pages scrolled sideways** when a project had a long link in its summary (`/projects`, `/projects/[id]`, `/dashboard`). Long words now wrap everywhere (`globals.css`, `Card`).
- **Tables hid columns off the right edge**, including the role and status dropdowns. Below 640px, `Table` now stacks each row with the column name beside each value. Every table gets this for free.
- **The officer navbar wrapped onto two lines** between 640 and 767px. The Menu button now stays until 768px, and its links are 44px tall.
- **Tapping a saved event, project, activity or task seemed to do nothing**, because the form is below the list. Those links, "Add ..." and the page after creating one now jump to the form (`#editor`).
- Dropdowns in tables use 16px text on phones, because iPhones zoom in on smaller fields. Small buttons are 44px tall on phones, and pages have less empty space.

**Consistency**

- **`BackLink`** (new) is the "← Officer home" link. Half the pages had no arrow.
- **`Container` has a `spacing` prop** (`page` or `message`), so every page starts at the same height.
- Section headings are `text-xl font-semibold tracking-tight`. The home page and the calendar's month stay larger on purpose.
- Links inside text are always the accent colour. Lists line up with their headings. "Go to the home page" is worded the same everywhere.

## Things the next person should know

- **New page?** Use `<Container as="section" spacing="page">` and `<BackLink>`. Don't add `py-16` by hand.
- **Dropdown in a table row?** Use `rowSelectClass` from `FormField.js` with an `aria-label`.
- **The `role` attributes in `Table.js` are needed.** Browsers stop announcing a table as a table once CSS stacks its rows.
- `/styleguide` shows `BackLink` and `Table`. Narrow the window to see the stacked rows.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build with a throwaway local database (`npx prisma dev`), sample data and deliberately long names. No Azure contacted.
- **Headless Chrome:** 33 page and role combinations (visitor, project lead, officer) at 320, 375, 640, 768 and 1280px. No page or table scrolls sideways, and the navbar stays on one line.
- **At 375px:** the menu opens and closes, the edit and add links land on the form, creating a task lands on its form, and a task status saves from a stacked row. The browser still reports the stacked table's rows, headers and cells.
- **axe-core:** 0 violations on 15 pages at 375 and 1280px.
- The local test database sometimes dropped connections (`P1017`), which showed the "couldn't load" pages. This also happened before these changes. Reloading worked, and the affected pages were checked again.
- **Not checked:** real phones, Safari or Firefox, a screen reader, pages with real photos.

## Next up

- **W5D4-FE:** loading, empty, error and "not allowed" states on every page.
- **W5D5-FE:** accessibility pass. Inline links in sentences are still text height, which the guidelines allow.

# Handoff: W5D5-FE Frontend: accessibility pass

**Branch:** `W5D5-FE` (from `main` @ `3e4f377`)
**Plan task:** "Accessibility pass: alt text, labels, focus, contrast (Lighthouse or axe)"
**Status:** Done. No API, database, login or permission changes, and no new packages.

## What was wrong and what changed

**Focus (keyboard and screen reader users)**

- **"Add ..." and saved-record links scrolled to the form but left focus in the list**, so the next Tab went
  the wrong way. Focus now moves to the form's heading, on projects, activities, events, tasks and expenses.
- **Focus was lost after creating a record, or deleting a task or a meeting note**, because the focused
  button disappeared. It now goes to the new form's heading, or to "Meeting notes".
- **Cancelling a note edit** and **"Clear choice" on an RSVP** lost focus too. It goes back to the note's Edit
  button, or to the options.
- **Attendance and task status dropdowns switched off while saving**, which dropped focus after every change. They
  now stay on and ignore a second change until the first is saved. RSVP choices work the same way.
- **The phone menu ignored Esc and stayed open over the page** when you tabbed past it. Both close it now.

**Contrast**

- **Form field borders were 1.25:1 on white**, so the boxes were hard to see. They are now 3.7:1 (`--field` in
  `globals.css`). axe doesn't check this. The new grey is a visible change, so the design team should agree.

**Labels**

- The dashboard had two regions both called "My tasks". The table is now "Tasks assigned to me".
- "Move up", "Move down" (RSVP builder) and "Clear choice" (RSVP page) have names that start with the words on the button, so voice
  control works.
- "Task deleted." is now in a status line that is always on the page, so screen readers can announce it.

**Alt text:** nothing to fix. Every image has it. Activity photos still use "Photo from <title>", because there is no alt
text column (see the W3D3 handoffs).

## Things the next person should know

- **Form below a list?** Link with `JumpLink`, and put `<JumpTarget id="editor">` around the form. If code swaps the
  form (`router.replace`), call `focusFormAfterChange("editor")` first.
- **Don't use `disabled` on the control someone is using while it saves.** Use `aria-disabled` and ignore changes.
- **Field borders use `border-field`.** `border-line` is for dividers and cards.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build in headless Chromium with a throwaway local PostgreSQL database. No Azure contacted.
- **axe-core** (plus its tap target size rule): 30 page and role combinations at 1280 and 320px. Two problems before, 0 after.
  Also 0 on open dialogs, on forms with errors and on a half-filled RSVP, where a third problem was found and fixed.
- **Every page:** one `h1`, no skipped headings, a title, no sideways scrolling, and visible focus while tabbing through.
- **Keyboard:** each focus fix above, with Enter, Tab and Esc. Jump links at 1280 and 375px, first and repeat presses.
- **Not checked:** a real screen reader (the plan asks for one try with VoiceOver or NVDA), Lighthouse, real phones, Safari
  or Firefox, pages with real photos.

## Next up

- **W6D1-FE:** fix accessibility issues; keyboard-only test of every page. Start with a VoiceOver try.

# Handoff — Frontend 6: Publish and archive buttons

**Branch:** `frontend-6-publish-archive` (from `main` @ `a40a54c`)
**Plan task:** "Add publish and archive buttons, then test the preview link (after Backend 3 and 5)" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** In progress (what's left: the preview link test, the second half of the task)

## What's done

- `src/components/officer/ProjectVisibility.js` (new): the buttons on `/officer/projects`. Each opens a
  confirm dialog, then sends one field to `PATCH /api/projects/[id]` (Backend 5).

  | Button | Sends | Afterwards |
  | --- | --- | --- |
  | Publish / Unpublish | `{ isPublic: true / false }` | Says so, with a link to the public page |
  | Archive | `{ archived: true }` | Goes to **Archived projects**, with the project in it |
  | Bring back | `{ archived: false }` | Opens the project in the editor |

- `src/lib/officer-content.js`: also loads archived projects, for `/officer/projects` only.
- `ContentPage.js`, `ContentForm.js`: show the buttons and the **Archived projects** list.
- `/projects/[id]/overview` and `docs/officer-guide.md` no longer say this can't be done.

## Setup

Nothing new: no packages, env variables, migrations or API changes.

## Decisions to check with the team

- **"Bring back" is beyond the plan,** which lists Publish, Unpublish and Archive. Without it, a wrong
  click on Archive could only be undone in the database.
- **A published project that is archived and brought back is public again right away** (Backend 5's rule).
  The dialog says so before the officer confirms.
- The officer guide was updated here rather than waiting for Frontend 10, so it doesn't stay wrong.

## Things the next person should know

- Publishing doesn't save the form: the public sees the last saved version, and the dialog says so.
- The archived list reads Prisma directly, like the rest of the page, not `GET /api/projects?archived=1`.

## Verification

- `npm run lint`, `npm run build`: pass.
- On a throwaway local PostgreSQL with the sample data, with a production build:
  - `node scripts/check-roles.mjs`: every row matches.
  - Publish, unpublish, archive and bring back, as the officer; a visitor saw the project appear, disappear
    and return. A lead has none of the buttons.
  - Failed saves (no answer, 401, 403, 404, 500, wrong reply): each says what happened. A triple click sends once.
    Esc while saving closes the dialog, and a late failure shows on the page.
  - 32 page and role pairs at 375px and 1280px: no error screens, console errors or sideways scrolling.
- **Not checked yet:** the preview link, real phones, and photos and receipts on real storage.

## Next up

The preview link test: every page at phone and desktop widths, including photos and receipts, with bugs
listed by page, steps and screenshot. Then Frontend 7 fixes them.

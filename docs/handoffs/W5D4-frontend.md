# Handoff: W5D4-FE Frontend: loading, empty, error and "not allowed" states

**Branch:** `claude/project-thread-p4q2zy` (from `main` @ `c32386c`)
**Plan task:** "Loading, empty, error and "not allowed" states on every page"
**Status:** Loading, empty and error states are done on every page. "Not allowed" has **one gap that needs Nergis's OK** (below). No API, database, login or permission changes, and no new packages.

## What was wrong and what changed

- **Home, login, register and the style guide had no error page of ours.** `src/app/error.js` now covers every page without its own, and `src/app/global-error.js` covers a failure in the layout itself.
- **Home hid "Featured projects" when the read failed or there were none.** The heading now always shows, with a loading, failed or "No projects yet" state under it.
- **"Try again" on `/projects` was only a link to the same page.** A failed read now reaches `projects/error.js`, whose button reads the data again.
- **The officer error page's second button led back to Officer home**, which makes the same access check. It now goes to the dashboard.
- **Officer pages, the calendar and Home showed a line of text while loading.** They now show grey blocks like the other pages, and every skeleton respects "reduce motion".

## Things the next person should know

- **`ErrorState`**: use it in every `error.js`. It never shows error details.
- **`LoadingState`**: use it as a `<Suspense>` fallback, with a `label` for screen readers.
- **`EmptyState`**: only after a read that worked. A failed read must reach an error state.
- `LoadingState` and `EmptyState` are on `/styleguide`.

## Needs Nergis: members sent away from `/officer` get no explanation

`src/proxy.js` sends a member who opens an `/officer` page to Home without saying why. The "Officer access required" message exists on every officer page, but only someone who was demoted while logged in ever sees it.

Suggested fix: let any logged-in user through the proxy to `/officer`. Each page already asks the database before reading anything, and shows the message itself. This would also let a newly promoted officer in without logging in again. It's a permission change, so it was left alone.

## Verification

See the pull request for the full list. Checked in headless Chrome against a production build and a throwaway local database (`npx prisma dev`). No Azure contacted.

- **Not checked:** `error.js` and `global-error.js` at the root (nothing on those pages fails on demand), Azure, real phones, Safari or Firefox, a screen reader.

## Next up

- **W5D5-FE:** accessibility pass (alt text, labels, focus, contrast).

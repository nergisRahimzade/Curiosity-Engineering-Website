# Handoff — Frontend 5: Real numbers on officer home

**Branch:** `frontend-5-officer-home-numbers` (from `main` @ `b9933b2`)
**Plan task:** "Show real numbers on officer home" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

- `src/lib/officer-stats.js`: counts with Prisma instead of returning made-up numbers. Each number
  counts the same thing as the page it summarises, so the two always agree:

  | Number | Counts | Same rule as |
  | --- | --- | --- |
  | Members | every account | `/officer/members` |
  | Upcoming events | events that haven't ended (a running one counts) | `splitByNow()` in `events.js` |
  | Open tasks | tasks not marked done, on projects that aren't archived | `/officer/tasks` |
  | Budget left, <term> | this term's budget minus its spending | `getTermSummary()`, which `officer-expenses.js` uses |

  - No budget for the term: "Not set", with "Set it on the Expenses page."
  - Over budget: the negative amount in red, with "Over budget" spelled out.
  - It calls `requireOfficer()` itself and returns `null` if the person isn't an officer. The page
    checks first, but budget figures are private, so it doesn't rely on every future caller doing so.
- `src/app/officer/page.js`: the "Sample numbers" badge and `isSample` are gone, since nothing is
  sample anymore. The label now includes the term, e.g. "Budget left, Fall 2026".
- `docs/officer-guide.md`: says what the four numbers count; the "Numbers on officer home" row is
  removed from **Not ready yet**.

## Setup

Nothing new: no packages, env variables, migrations or API changes.

## Decisions to check with the team

- **"Members" counts every account, officers included.** That's what the Members page counts too.
- **`isSample` was removed rather than set to `false`.** With no sample numbers left, the flag and its
  badge would only be dead code.

## Things the next person should know

- The guide's `profile-menu.png` screenshot still shows the old sample numbers. Frontend 10 can take a new one.
- The numbers are read on every visit (the page is dynamic), so there's no cache to clear.

## Verification

- `npm run lint`, `npm run build`: pass. `node scripts/check-roles.mjs`: every row matches.
- Against the Supabase dev database, with a production build (`next start`) in headless Chrome as the
  sample officer: "Members 5 · Upcoming events 6 · Open tasks 1 · Budget left, Fall 2026 $454.01".
  Those match counts written by hand in SQL ($500.00 budget minus $45.99 spent).
- No "Sample numbers" text left; no sideways scrolling at 360px; no console errors.
- A visitor opening `/officer` is still sent to `/login`.
- Not checked in a browser: the "Not set" and "Over budget" cases. Testing them would mean changing the shared budget row.

## Next up

Frontend 6: publish and archive buttons, then test the preview link.

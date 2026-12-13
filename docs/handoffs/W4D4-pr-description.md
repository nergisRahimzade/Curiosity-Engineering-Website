<!-- W4D4-FE: Revised after Claude review; ready to copy into the task PR. -->
# W4D4-FE: log expenses and track term budgets

## Plan task

**ID:** W4D4-FE — [tasks.md](../plan/tasks.md)

"Expense log page with budget remaining"

## What changed

- Add officer-only `/officer/expenses`, linked from officer home, with term/archive
  filtering, expense history, spending by project and budget/spent/remaining totals.
- Add exact-cent expense and budget forms. Edits send only changed fields;
  expenses can be archived/restored and follow their date into the correct term.
- Add private receipt upload/opening separately from text saves. Receipt links
  explicitly disable prefetching so viewing the log does not fetch receipt files.
- Include loading, empty, missing-budget, zero-budget, overspent, denied and retry
  states. Failed saves keep entries; duplicate submits are blocked.

## Review changes

- Disable prefetch on both table and editor receipt links; clarify the new-tab label.
- Keep the API's explicit 400 rejection message. The shared save hook exposes an
  optional response status; other forms keep their existing display behavior.
- Retain cautious copy for lost/malformed replies and 500s: these do not always
  establish whether a write succeeded. A failed request must not invite a duplicate expense.
- Name the shared integer-ID helper `parseId` locally and explain its use for expenses.
- Clarify that browser verification used a **local production build**, with no live
  deployment or Azure traffic. No packages were installed for this task.

## Commits and why

| Commit | What | Why |
| --- | --- | --- |
| `c5bce3a` | Expense log, budgets, receipts and Claude review fixes | Deliver W4D4-FE with guarded reads, exact cents, retained entries and controlled receipt fetching |

A following documentation-only commit adds this description and the frontend handoff.

## Decisions and anything beyond the plan

The FE task row names the log and remaining budget. This implementation also
exposes **budget editing, archive/restore and receipt upload** through the existing
W4D3-BE APIs. Those are scope additions to the terse FE row; they introduce no new
backend policy, schema or dependencies. The calendar and limits remain in the API's
shared validation module. Money inputs retain the documented strict format (`12.50`).

Full lists match the backend's club-sized reads. Streamed content requires
JavaScript, consistent with the existing officer forms. New terms can be typed
into the term filter so their budgets can be set before expenses are recorded.

## How it was checked

Final verification details are in [W4D4-frontend.md](W4D4-frontend.md).

- [x] Final lint and production build
- [x] 32 money/form assertions and browser checks against a localhost production build
- [x] Role/leak checks, real writes and outage retry; simulated receipt storage success
- [x] Phone/desktop layout and axe checks; reproduced navigation/accessibility fixes
- [x] Review regression: receipt links stay idle until clicked; 400 copy/focus,
  500/network feedback, real retry and existing officer project editor pass
- [x] No new secrets/env vars/packages
- [x] No schema change or migration

PGlite, its socket adapter and axe were already available in the checkout's
`node_modules`; Playwright came from the existing Codex runtime. `/tmp/w4d4-fe/`
contains temporary scripts, synthetic database fixtures and screenshots, not an
npm installation. Receipt storage success/delivery and selected failure replies
were simulated; normal expense/budget writes and outage recovery used the real
local API and database. Live Azure database/storage remain unverified.

## Handoff

- [x] [W4D4-frontend.md](W4D4-frontend.md)

## Files owned by someone else

No backend files changed. `src/components/projects/SaveForm.js`, shared with
W3D2/W3D5 frontend forms, gained optional HTTP-status metadata so expense forms can
preserve a definite 400 rejection. The existing officer project form is included
in the focused regression checks.

`W3D5-FE-claude-review.patch` is excluded from the commits. The temporary expense
working plan was moved into `/tmp/w4d4-fe/`; it is not part of this PR.

## AI use

Codex implemented and locally checked the task. Claude reviewed it in
`W4D4-FE-claude-review.md`; Codex addressed the applicable findings and revised this
description. Human review and understanding remain required before merge.

## Open questions for review

Confirm the scope additions above and verify real Azure receipt upload/delivery
when storage is configured.

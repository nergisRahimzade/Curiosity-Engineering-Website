<!-- W4D4-FE: Expense log implementation and verification handoff. -->
# Handoff — W4D4-FE Frontend: expense log and budget remaining

**Branch:** `W4D4-FE` (from `main` @ `f149bf1`)
**Plan task:** "Expense log page with budget remaining"
**Status:** Implemented, reviewed and locally verified. Code committed as `c5bce3a`;
ready for Nergis's review and merge.

## What's done

- `/officer/expenses`: a bookmarkable term/archive filter, budget/spent/remaining
  summary, spending per project, shared expense table and add/edit form.
- The summary distinguishes a missing budget, a zero budget and overspending.
  It always excludes archived expenses, even when the table includes them.
- Officers can set a term budget, log expenses, edit only changed fields, archive
  and restore records, and upload/replace a receipt separately from text saves.
- Dollars are split into integer dollars/cents before addition; no decimal
  multiplication or rounding. The API's schemas enforce limits in both places.
- The date determines the term using the existing calendar. A create, date move
  or archive save opens the matching term/archive view with the editor enabled.
- Active projects are available for new links; an existing link to an archived
  project stays selected and survives unrelated edits. Historical costs count.
- `officer-expenses.js` checks the current database officer role before all
  private reads, then reuses the API's selects, serializer and summary helpers.
  Visitors go to login; demoted officers see the existing denied screen.
- Loading, empty, invalid filter, unavailable edit and inherited error/retry
  states stay distinct. Failed saves preserve entries, focus the problem and
  block duplicate submissions. Unconfirmed writes are described honestly.
- Expense links jump to the editor, so phone users do not have to find it below
  both tables. Filters align at their input edges on wider screens.
- Receipts accept JPEG/PNG/WebP/PDF up to the backend's shared 5 MiB limit.
  Only the protected receipt route leaves the server. PDF download versus image
  opening is handled by that route; uploads keep unsaved expense text.
- Officer home links to Expenses. No existing task/meeting implementation changed.

## Setup

No new packages, environment variables, migrations or API routes. Receipt storage
uses the existing Azure configuration described in W3D3-BE and W4D3-BE.

## Decisions to check with the team

- The term box offers saved terms and accepts another `YYYY-season` term, so an
  officer can set a future term's budget. Calendar boundaries remain in the API's
  existing `expense-validation.js`.
- Full lists match the backend's club-sized data assumption. Larger lists would
  need pagination/search in a later task.
- Filters and switching records discard unsaved entries. Saves and receipt
  uploads preserve entries on failure. Streamed officer content requires JavaScript,
  matching the existing officer forms; native GET filtering works once visible.

## Things the next person should know

- Expense forms reuse `useSaveForm`; review added optional HTTP-status metadata
  to that shared hook. Expense forms keep explicit 400 rejection text while
  describing lost/malformed/500 replies as unconfirmed. Backend code is unchanged.
- The expense editor key includes term/archive view. The shared save hook stays
  locked during navigation; the new view must mount a fresh editor. A real browser
  check caught and verified this date-move/archive regression.
- `ReceiptUpload` has its own submit because the receipt endpoint takes multipart
  data and returns `{ expense }`, unlike the photo endpoint. It never embeds PDFs
  or sends the underlying Blob URL to the browser.

## Verification

Agent-run Dec 13, 2026, against a **local production build** (`next build`/`next start`)
and synthetic local data. No live deployment or Azure was contacted.

- `npm run lint`: exit 0, no problems. `NEXT_TELEMETRY_DISABLED=1 npm run build`:
  exit 0, `/officer/expenses` streams request-time data behind Suspense (◐).
- `git diff --check`: exit 0.
- **32 temporary money/form assertions:** exact cents (including 0.29), invalid
  precision/exponents/negative/oversized inputs, null project clearing, changed
  fields, budget zero, half-typed dates and Pacific midnight. The initial check
  failed before the new helper existed.
- **Local production-build browser + disposable PostgreSQL (PGlite), real migrations and
  synthetic fixtures:** private officer reads, summary/project totals, absent/zero/
  overspent budgets, real budget PUT, exact-cent creation, changed-only PATCH,
  duplicate-submit lock, no-change saves, date moves, archive and restore.
- **Roles:** visitor/member/lead/officer, stale officer token and deleted account;
  page/API/receipt guards and private-marker checks. A real database demotion
  during editing refused the save and blocked subsequent page reads.
- **History/navigation:** preserved/unlinked an archived project association,
  excluded archived expense totals, checked invalid/repeated filters and edit IDs,
  and used the native GET filter. Phone edit navigation first failed with the
  editor below the viewport, then passed after adding editor anchors.
- **Failures:** injected 400/401/403/404/500 and dropped-network save replies kept
  text, focused the message/field and recovered on real retry. A real renamed
  expense table produced the officer error boundary; restoring it and selecting
  Try again recovered the report.
- **Receipts:** missing/type/size checks, real API rejection of invalid PDF bytes,
  explicitly simulated storage success and 401/403/404/413/500 replies, protected
  link shape, and retained unsaved expense text across upload/refresh.
- **UI:** 320/390/768/1280px without page overflow; the shared table scrolls inside
  its region on phones. Inspected desktop and phone screenshots. Axe WCAG A/AA/
  2.1 AA found zero violations on desktop, archive-inclusive log and phone editor.
  No unexpected browser errors.
- **Keyboard:** Tab/Enter saved an expense, Enter opened the native budget
  disclosure, and a new term's $0 budget saved correctly. Scratch interaction
  checks wait for hydration before focusing controls.
- Fixed two reproduced implementation issues: definition-list markup around the
  overspending message, and the locked editor after term/archive navigation.
  One scratch receipt-focus assertion also needed to match the actual 404 copy;
  the focused error itself was correct. Final browser regression ended PASS.
- Temporary checks and screenshots: `/tmp/w4d4-fe/` (not a committed test suite).
- Live Azure database/storage, Safari/Firefox, physical phones and a real screen
  reader are not verified. Receipt storage success is simulated and identified as such.

## Claude review follow-up

- Both receipt buttons now pass `prefetch={false}`. Opening/hovering the log must
  not download private receipt files; following a receipt link is an explicit action.
- Explicit 400 rejection copy is preserved. HTTP 500 remains unconfirmed, since
  an error response can occur after a write. The optional money-input leniency
  suggestion was left out; the format is explained beside the forms.
- Expense ID parsing uses a documented local `parseId` alias.
- No npm install was run during W4D4-FE. PGlite/socket/axe were already in
  `node_modules`, and Playwright was in the Codex runtime. Only temporary scripts,
  fixtures and screenshots were created under `/tmp/w4d4-fe/`.
- The temporary working plan was moved out of the repo; keep the old W3D5 review
  patch untracked. Budget editing, archive/restore and receipt upload are explicitly
  flagged as additions to the terse FE row in the revised PR description.
- The implementation and review fixes are in `c5bce3a` (`W4D4-FE: add expense log
  and address review`). An accompanying documentation commit adds this handoff
  and the PR description with that real implementation hash.
- **Fresh verification after review:** lint, production build, all 32 money/form
  assertions and the full local production-browser regression pass. Focused checks
  verify 400 copy/focus for expense and budget forms, 500/network uncertainty and
  successful retry, no receipt request on visibility/hover, one protected request
  on an explicit new-tab click, and the existing officer project's 400/save flow.

## Next up

W4D5-FE: RSVP form builder (officer) and RSVP fill page (member). The form API is
W4D4-BE; responses are W4D5-BE. Use their handoffs before implementing that task.

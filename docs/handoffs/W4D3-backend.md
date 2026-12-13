# Handoff: W4D3-BE Backend: expenses and budget API

**Branch:** `W4D3-BE` (from `W4D2-FE` @ `186e9ac`, which reaches `main` through PR #39)
**Plan task:** "Expenses and budget API: amounts in cents, totals per term and per project; receipt upload"
**Status:** Built. Lint and build pass. **Not run against a database or Blob Storage**: Azure was
unreachable on Dec 13 and Nergis tests by hand.

## What's done

Every route is **officers only**.

| Route | Request | Reply |
| --- | --- | --- |
| `GET /api/expenses?term=2027-spring&archived=1` | `term` optional (default: this term, Pacific); `archived=1` also lists archived ones | `200 { term, expenses }`, newest first |
| `POST /api/expenses` | `{ date, amountCents, category, description, projectId? }` | `201 { expense }` |
| `PATCH /api/expenses/[id]` | Only the fields that change, plus `archived: true \| false` | `200 { expense }` |
| `GET /api/expenses/[id]/receipt` | | The file (PDFs download, images open) |
| `POST /api/expenses/[id]/receipt` | Multipart, one `file` field | `201 { expense }` |
| `GET /api/budget` | | `200 { terms: [{ term, budgetCents, spentCents, remainingCents }] }`, newest first |
| `GET /api/budget/[term]` | | `200 { term, budgetCents, spentCents, remainingCents, byProject }` |
| `PUT /api/budget/[term]` | `{ totalCents }` | `200`, the same shape as GET |

**An expense in a reply** (`toExpense()` in `src/lib/expenses.js`) looks like this:

```
{ id, date: "2027-02-03", term: "2027-spring", amountCents, category, description,
  project: { id, title } | null, recordedBy: { id, name }, archived,
  receiptUrl: "/api/expenses/7/receipt" | null }
```

- **`receiptUrl`** is the officer-only route, never the blob's own address.
- **`byProject`** looks like `[{ project: { id, title } | null, spentCents }]`, where `null` means whole-club spending. It's sorted by the most spent.
- **When no budget is set:** `budgetCents` and `remainingCents` are `null`.

**Errors:**
- `400 { error: "Invalid expense details." / "Invalid budget details.", errors }`
- `401`, `403`
- `404`: "Expense not found." or "Receipt not found."
- `413`: the receipt is over 5 MiB
- `500`: "Unable to load or save expenses…"

**The rules:**
- **Terms (Nergis, Dec 13):** an expense counts toward the term its date falls in:
  - January to May = spring
  - June and July = summer
  - August to December = fall

  Labels look like `2027-spring`. The calendar lives only in `src/lib/expense-validation.js`
  (`termOf`, `termRange`). There's no schema change.
- **Money:** whole cents only. Each expense is 1 cent to $1,000,000. A budget can be $0 or more.
- **Archive, never delete:** there's no `DELETE`. An archived expense doesn't count toward totals.
  `archived: false` brings it back.
- **The recorder** is always the officer who logs the expense. A `recordedById` in the body is
  rejected, because the schemas are `.strict()`.
- **Projects:** an expense can be put on a live project only. Spending that's already on a project
  that's archived later stays there and still counts.
- **Sensitive writes:** every write re-reads the officer role inside its transaction and locks the
  expense row (expense first, then project).
- **Receipts (Nergis, Dec 13):**
  - JPEG, PNG, WebP or PDF, up to 5 MiB. The file's bytes are checked, not only its type.
  - Stored in the same private container as photos, under `receipts/<expense id>/`.
  - A new upload replaces the link; the old file is kept, as for photos.
  - PDFs are sent as downloads, and every receipt reply has `Content-Security-Policy: sandbox`.

**Files:**
- `src/lib/expense-validation.js`: Zod schemas, the term calendar and `formatCents`. Browser-safe, for the W4D4-FE form.
- `src/lib/expenses.js`:
  - reply shape and messages: `toExpense` and the replies
  - totals: `getTermSummary`, `getAllTerms`
  - checks: `lockExpense`, `checkExpenseProject`
- Routes: `src/app/api/expenses/` and `src/app/api/budget/`.
- `src/lib/photo-upload.js` (W3D3 code): the upload reader is split so `readReceipt` can share it.
  `readPhoto` behaves as before.
- `src/lib/blob-storage.js` (W3D3 code): `storedBlob` also accepts `.pdf`, but only for receipts.
- `scripts/check-roles.mjs`: 10 rows added.

## Setup

None: no new env vars, packages or migrations. Receipts use the existing
`AZURE_STORAGE_ACCOUNT_URL` and `AZURE_STORAGE_PHOTO_CONTAINER`.

## Decisions to check with the team

- **Categories** are still free text (up to 50 characters), as the W1D5 schema comment says.
  A fixed list would only need a change in `expense-validation.js`.
- **Summer** is its own term. If the club doesn't budget for summer, its spending still shows
  under `20xx-summer`.

## Things the next person should know

- **Totals across all terms:** `getAllTerms` reads every live expense's date and amount and adds
  them up in JavaScript, so the term rule is written in one place. That's fine for a club's volume.
- **A rare clash:** two officers setting a *new* term's budget at the same moment can make one of
  them get a 500 (unique key). Trying again works.

## Verification

- `npm run lint` and `npm run build` pass.
- A scratch Node check (not committed) passed 27 of 27. It covered:
  - **Term calendar:** the first and last day of each season, the ranges, and the label.
  - **Schemas:** 0 cents, 12.5 cents, a `recordedById` in the body, Feb 30, an empty update, archiving, budget 0 and a negative budget.
  - **`formatCents`.**
  - **Receipt reader:** a real PDF accepted, a PDF refused as a photo, a fake PDF refused, and JPEG accepted for both.
- **Not run:** `scripts/check-roles.mjs`, and any request against a database or Blob Storage.

## Next up

W4D4-FE: the expense log page with budget remaining (`/officer/expenses`), using these routes.

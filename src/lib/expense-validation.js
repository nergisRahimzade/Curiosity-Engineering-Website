// W4D3-BE: Expense and budget rules (Zod) and the term calendar, shared by the
// expenses API and the W4D3/W4D4 officer forms. Browser-safe: no database.
import { z } from "zod";

// --- Terms --------------------------------------------------------------------
// Which term an expense counts toward comes from its date (Nergis, Dec 13, 2026):
//   Jan–May = spring, Jun–Jul = summer, Aug–Dec = fall.
// Labels look like "2027-spring", the same form as the seeded "2026-fall" budget.
// This is the only place the calendar is written down: change it here and the
// totals, filters and forms all follow.
export const TERM_SEASONS = ["spring", "summer", "fall"];
const SEASON_MONTHS = { spring: [1, 5], summer: [6, 7], fall: [8, 12] };
export const TERM_PATTERN = /^(\d{4})-(spring|summer|fall)$/;

// "2027-03-14" → "2027-spring". Expense dates are plain days (no time), so no
// time-zone change is needed: the officer already typed the Pacific day.
export function termOf(isoDate) {
  const [year, month] = isoDate.split("-").map(Number);
  const season = TERM_SEASONS.find((name) => month <= SEASON_MONTHS[name][1]);
  return `${year}-${season}`;
}

// "2027-spring" → { from: "2027-01-01", to: "2027-05-31" } (both days included).
export function termRange(term) {
  const [, year, season] = term.match(TERM_PATTERN);
  const [first, last] = SEASON_MONTHS[season];
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(Date.UTC(Number(year), last, 0)).getUTCDate();
  const pad = (n) => String(n).padStart(2, "0");
  return { from: `${year}-${pad(first)}-01`, to: `${year}-${pad(last)}-${pad(lastDay)}` };
}

// "2027-spring" → "Spring 2027", for pages.
export function termLabel(term) {
  const [, year, season] = term.match(TERM_PATTERN);
  return `${season[0].toUpperCase()}${season.slice(1)} ${year}`;
}

export const termSchema = z.string().regex(TERM_PATTERN, "Use a term like 2027-spring.");

// --- Money ----------------------------------------------------------------------
// Whole cents only (architecture, "Data"): $12.50 is 1250. One expense is at
// most $1,000,000, far below what the Int column can hold, so totals stay exact.
export const MAX_EXPENSE_CENTS = 100_000_000;
const cents = z.number().int("Use whole cents.");

// --- Expenses -------------------------------------------------------------------
const MAX_INT_ID = 2147483647;
const fields = z.object({
  date: z.iso.date(),
  amountCents: cents.min(1, "The amount must be more than $0.00.").max(MAX_EXPENSE_CENTS),
  // Free text until the team agrees on a fixed list (schema comment, W1D5).
  category: z.string().trim().min(1, "Add a category.").max(50),
  description: z.string().trim().min(1, "Describe the expense.").max(500),
  // null = spending for the whole club, not one project.
  projectId: z.number().int().min(1).max(MAX_INT_ID).nullable(),
});

// POST /api/expenses. Receipts are uploaded afterwards, to /api/expenses/[id]/receipt.
export const createExpenseSchema = fields.extend({ projectId: fields.shape.projectId.default(null) }).strict();

// PATCH /api/expenses/[id]: only the fields that change. archived: true hides an
// expense from the totals; nothing is ever deleted (architecture, "Data").
export const updateExpenseSchema = fields.extend({ archived: z.boolean() }).partial().strict().refine(
  (value) => Object.keys(value).length > 0, "Send at least one expense field.",
);

// PUT /api/budget/[term]: the term's total budget. $0 is allowed (no budget yet).
export const budgetSchema = z.object({
  totalCents: cents.min(0, "The budget can't be negative.").max(MAX_EXPENSE_CENTS * 10),
}).strict();

// 1250 → "$12.50" (negative for overspending: -500 → "-$5.00").
export function formatCents(value) {
  const sign = value < 0 ? "-" : "";
  return `${sign}$${(Math.abs(value) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

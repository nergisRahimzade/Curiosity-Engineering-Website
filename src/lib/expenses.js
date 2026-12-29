// W4D3-BE: Shared expense and budget reads, checks and replies for the
// expenses and budget APIs, and the W4D4-FE expense log page.
//
// SERVER ONLY: it loads Prisma. The browser-safe rules (Zod, terms, money
// formatting) are in expense-validation.js.
//
// Who may do what (architecture, "expenses" and "budget" tables): officers only,
// for reading and writing. Every write re-reads the role inside its transaction
// ("sensitive actions re-check the database"), because a JWT can't be taken back.
// Expenses are archived, never deleted, so past totals stay correct.
import { termOf, termRange } from "@/lib/expense-validation";

export {
  createExpenseSchema, updateExpenseSchema, budgetSchema, termSchema, termOf, termRange,
} from "@/lib/expense-validation";
export { recheckOfficer } from "@/lib/permissions";

// --- Reading -----------------------------------------------------------------------

// Only names leave the server for the project and the officer, never emails.
export const expenseSelect = {
  id: true,
  date: true,
  amountCents: true,
  category: true,
  description: true,
  receiptUrl: true,
  archived: true,
  project: { select: { id: true, title: true } },
  recordedBy: { select: { id: true, name: true } },
};

// Newest spending first; id breaks ties so the order never jumps around.
export const expenseOrder = [{ date: "desc" }, { id: "desc" }];

// Every expense reply goes through toExpense(), so routes and pages get one shape.
// The file's path itself never leaves the server: officers open the receipt
// through /api/expenses/[id]/receipt, which checks the role first.
export function toExpense(row) {
  const date = row.date.toISOString().slice(0, 10);
  return {
    id: row.id,
    date,
    term: termOf(date),
    amountCents: row.amountCents,
    category: row.category,
    description: row.description,
    project: row.project,
    recordedBy: row.recordedBy,
    archived: row.archived,
    receiptUrl: row.receiptUrl ? `/api/expenses/${row.id}/receipt` : null,
  };
}

// A term's expenses as Prisma's where clause: dates from its first to its last day.
export function termWhere(term) {
  const { from, to } = termRange(term);
  return { date: { gte: new Date(`${from}T00:00:00.000Z`), lte: new Date(`${to}T00:00:00.000Z`) } };
}

// One term's budget, spending and spending per project (archived expenses don't count).
// "Whole club" spending has project null.
export async function getTermSummary(db, term) {
  const [budget, groups] = await Promise.all([
    db.budget.findUnique({ where: { term }, select: { totalCents: true } }),
    db.expense.groupBy({ by: ["projectId"], where: { ...termWhere(term), archived: false }, _sum: { amountCents: true } }),
  ]);
  const ids = groups.map((group) => group.projectId).filter((id) => id !== null);
  const projects = ids.length
    ? await db.project.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })
    : [];
  const titles = new Map(projects.map((project) => [project.id, project.title]));
  const byProject = groups
    .map((group) => ({
      project: group.projectId === null ? null : { id: group.projectId, title: titles.get(group.projectId) },
      spentCents: group._sum.amountCents ?? 0,
    }))
    .sort((a, b) => b.spentCents - a.spentCents);
  const spentCents = byProject.reduce((sum, row) => sum + row.spentCents, 0);
  const budgetCents = budget?.totalCents ?? null;
  return {
    term,
    budgetCents,
    spentCents,
    // null when no budget is set for the term yet: "remaining" would mean nothing.
    remainingCents: budgetCents === null ? null : budgetCents - spentCents,
    byProject,
  };
}

// Every term with a budget or with spending, newest first. The term comes from
// each expense's date in JavaScript (termOf), so the calendar lives in one place.
// A club logs a few hundred expenses a year, so reading the dates is cheap.
export async function getAllTerms(db) {
  const [budgets, rows] = await Promise.all([
    db.budget.findMany({ select: { term: true, totalCents: true } }),
    db.expense.findMany({ where: { archived: false }, select: { date: true, amountCents: true } }),
  ]);
  const terms = new Map(budgets.map((b) => [b.term, { term: b.term, budgetCents: b.totalCents, spentCents: 0 }]));
  for (const row of rows) {
    const term = termOf(row.date.toISOString().slice(0, 10));
    if (!terms.has(term)) terms.set(term, { term, budgetCents: null, spentCents: 0 });
    terms.get(term).spentCents += row.amountCents;
  }
  return [...terms.values()]
    .map((t) => ({ ...t, remainingCents: t.budgetCents === null ? null : t.budgetCents - t.spentCents }))
    .sort((a, b) => termSortKey(b.term) - termSortKey(a.term));
}

// "2027-spring" → 20270, "2027-fall" → 20272, so terms sort by time, not by letter.
function termSortKey(term) {
  const [year, season] = term.split("-");
  return Number(year) * 10 + ["spring", "summer", "fall"].indexOf(season);
}

// --- Replies -----------------------------------------------------------------------

// Money and receipts are private: no reply is ever cached.
export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function invalidExpense(issues) {
  return respond({ error: "Invalid expense details.", errors: issues }, 400);
}
export function invalidBudget(issues) {
  return respond({ error: "Invalid budget details.", errors: issues }, 400);
}
export function badExpenseId() {
  return invalidExpense([{ path: ["id"], message: "Expense IDs are whole numbers." }]);
}
export function expenseNotFound() {
  return respond({ error: "Expense not found." }, 404);
}
// Logs only the error code, never the data, then a plain message for the user.
export function expenseFailure(error) {
  console.error("Expenses API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save expenses. Please try again later." }, 500);
}

// --- Checks inside a transaction -----------------------------------------------------

// Locks one expense row until the transaction ends, so two officers saving at
// once can't interleave. Always the expense first, then its project.
export async function lockExpense(tx, id) {
  const rows = await tx.$queryRaw`SELECT id FROM expenses WHERE id = ${id} FOR UPDATE`;
  return rows.length ? null : expenseNotFound();
}

// New spending can only go to a live project. FOR SHARE stops the project being
// archived halfway through the save. null projectId = whole club: always fine.
export async function checkExpenseProject(tx, projectId) {
  if (projectId == null) return null;
  const rows = await tx.$queryRaw`SELECT archived FROM projects WHERE id = ${projectId} FOR SHARE`;
  if (rows.length && !rows[0].archived) return null;
  return invalidExpense([{ path: ["projectId"], message: "Choose an active project, or none for whole-club spending." }]);
}

// A validated body → what Prisma saves (the date becomes a Date at UTC midnight,
// as for project and task dates).
export function toExpenseData(data) {
  const result = { ...data };
  if ("date" in result) result.date = new Date(`${result.date}T00:00:00.000Z`);
  return result;
}


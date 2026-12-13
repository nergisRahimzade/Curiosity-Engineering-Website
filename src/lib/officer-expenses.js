// W4D4-FE: Private expense page reads, guarded by the current database role.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { expenseOrder, expenseSelect, getAllTerms, getTermSummary, termWhere, toExpense } from "@/lib/expenses";
import { termOf, termSchema } from "@/lib/expense-validation";
import { pacificToday } from "@/lib/expense-forms";

export async function getOfficerExpenses(query) {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer expense permission check failed");
  }
  const today = pacificToday();
  const term = query.term ?? termOf(today);
  if (!termSchema.safeParse(term).success || (query.archived !== undefined && !["0", "1"].includes(query.archived))) {
    return { status: 400 };
  }
  const withArchived = query.archived === "1";
  // Use the same filters, money totals and record shape as the existing APIs.
  const [rows, summary, terms, projects] = await Promise.all([
    prisma.expense.findMany({
      where: { ...termWhere(term), ...(withArchived ? {} : { archived: false }) },
      select: expenseSelect, orderBy: expenseOrder,
    }),
    getTermSummary(prisma, term), getAllTerms(prisma),
    prisma.project.findMany({ where: { archived: false }, select: { id: true, title: true, isPublic: true }, orderBy: [{ title: "asc" }, { id: "asc" }] }),
  ]);
  return { today, term, withArchived, expenses: rows.map(toExpense), summary, terms, projects };
}

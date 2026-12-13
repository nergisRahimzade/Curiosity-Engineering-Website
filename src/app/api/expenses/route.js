// W4D3-BE: The expense log (officers only): list one term's expenses and log new ones.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { readBody } from "@/lib/project-api";
import {
  createExpenseSchema, termSchema, termOf, expenseSelect, expenseOrder, toExpense, toExpenseData, termWhere,
  respond, invalidExpense, expenseFailure, recheckOfficer, checkExpenseProject,
} from "@/lib/expenses";

// Today's date in Pacific time, so "this term" flips at Pacific midnight.
function todayPacific() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
}

// GET /api/expenses?term=2027-spring&archived=1 → 200 { term, expenses }.
// Without ?term= it lists the current term. Archived expenses are left out
// unless archived=1 is sent.
export async function GET(request) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;

  const query = new URL(request.url).searchParams;
  const term = query.get("term") ?? termOf(todayPacific());
  const checked = termSchema.safeParse(term);
  if (!checked.success) return invalidExpense([{ path: ["term"], message: "Use a term like 2027-spring." }]);
  const withArchived = query.get("archived") === "1";

  try {
    const rows = await prisma.expense.findMany({
      where: { ...termWhere(term), ...(withArchived ? {} : { archived: false }) },
      select: expenseSelect,
      orderBy: expenseOrder,
    });
    return respond({ term, expenses: rows.map(toExpense) });
  } catch (error) { return expenseFailure(error); }
}

// POST /api/expenses: { date, amountCents, category, description, projectId? } → 201 { expense }.
// The officer logging it is always the recorder, never a body field.
export async function POST(request) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const body = await readBody(request, createExpenseSchema, invalidExpense);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      const problem = (await recheckOfficer(tx, auth.user.id)) ?? (await checkExpenseProject(tx, body.data.projectId));
      if (problem) return problem;
      const row = await tx.expense.create({
        data: { ...toExpenseData(body.data), recordedById: auth.user.id },
        select: expenseSelect,
      });
      return respond({ expense: toExpense(row) }, 201);
    });
  } catch (error) { return expenseFailure(error); }
}

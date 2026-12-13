// W4D3-BE: Fix or archive one expense (officers only). There is no DELETE:
// expenses are archived (archived: true) so past budget totals stay correct.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  updateExpenseSchema, expenseSelect, toExpense, toExpenseData, respond, invalidExpense, badExpenseId,
  expenseFailure, recheckOfficer, lockExpense, checkExpenseProject,
} from "@/lib/expenses";

// PATCH /api/expenses/[id]: only the fields that change → 200 { expense }.
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badExpenseId();
  const body = await readBody(request, updateExpenseSchema, invalidExpense);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      // Expense first, then role, then project: the same order in every route.
      const problem = (await lockExpense(tx, id))
        ?? (await recheckOfficer(tx, auth.user.id))
        // Moving spending to a project: that project must be live. Leaving the
        // project unchanged is fine even if it was archived since.
        ?? ("projectId" in body.data ? await checkExpenseProject(tx, body.data.projectId) : null);
      if (problem) return problem;
      const row = await tx.expense.update({ where: { id }, data: toExpenseData(body.data), select: expenseSelect });
      return respond({ expense: toExpense(row) });
    });
  } catch (error) { return expenseFailure(error); }
}
